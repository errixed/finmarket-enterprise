import {
    test,
    before,
    after
} from "node:test";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

import app from "../../src/app.js";
import config from "../../src/config.js";

import initializeIdentityModels
    from "../../src/config/initialize-identity-models.js";

import User
    from "../../src/modules/identity/models/User.js";

import AdvisorProfile
    from "../../src/modules/identity/models/AdvisorProfile.js";

import AdvisorSpecialistAssignment
    from "../../src/modules/identity/models/AdvisorSpecialistAssignment.js";

import { hashPassword }
    from "../../src/modules/identity/passwordService.js";

import { authorizationService }
    from "../../src/modules/identity/authorizationService.js";

import {
    connectTestDatabase,
    disconnectTestDatabase
} from "../helpers/testDatabase.js";

let server;
let baseURL;
let admin;
let advisor;
let otherAdvisor;
let specialist;
let otherSpecialist;

const password = "Password123!";

function uniqueEmail(prefix) {
    return `${prefix}-${randomUUID()}@example.com`;
}

async function request(
    method,
    path,
    body,
    token
) {
    const response = await fetch(
        `${baseURL}${path}`,
        {
            method,
            headers: {
                "Content-Type": "application/json",
                ...(token
                    ? {
                        Authorization: `Bearer ${token}`
                    }
                    : {})
            },
            body: body === undefined
                ? undefined
                : JSON.stringify(body)
        }
    );

    return {
        status: response.status,
        body: await response.json()
    };
}

function assertError(result, status, code) {
    assert.equal(
        result.status,
        status,
        JSON.stringify(result.body)
    );

    assert.equal(result.body.success, false);

    if (code) {
        assert.equal(
            result.body.error.code,
            code
        );
    }
}

async function login(email, suppliedPassword = password) {
    const result = await request(
        "POST",
        "/auth/login",
        {
            email,
            password: suppliedPassword
        }
    );

    assert.equal(
        result.status,
        200,
        JSON.stringify(result.body)
    );

    return result.body.data.token;
}

async function register(role, prefix) {
    const email = uniqueEmail(prefix);

    const result = await request(
        "POST",
        "/auth/register",
        {
            name: "Phase III Test User",
            email,
            password,
            role,
            ...(role === "ADVISOR"
                ? {
                    profile: {
                        specialties: ["Retirement Planning"],
                        consultationTypes: ["ONLINE"],
                        bio: "Private test profile",
                        isPublic: false
                    }
                }
                : {})
        }
    );

    assert.equal(
        result.status,
        201,
        JSON.stringify(result.body)
    );

    return {
        ...result.body.data,
        token: await login(email)
    };
}

async function invite(owner, recipient) {
    const result = await request(
        "POST",
        "/advisor-invitations",
        {
            specialistUserId: recipient.user.id
        },
        owner.token
    );

    assert.equal(
        result.status,
        201,
        JSON.stringify(result.body)
    );

    return result.body.data;
}

function signCustomToken(account, options = {}) {
    const payload = {
        role: account.user.role,
        tokenVersion: 0,
        ...options.payload
    };

    for (const claim of options.omit ?? []) {
        delete payload[claim];
    }

    return jwt.sign(
        payload,
        options.secret ?? config.JWT_SECRET,
        {
            algorithm: options.algorithm ?? "HS256",
            subject: account.user.id,
            issuer: options.issuer ?? config.JWT_ISSUER,
            audience: options.audience ?? config.JWT_AUDIENCE,
            ...(options.noExpiration
                ? {}
                : {
                    expiresIn: options.expiresIn ?? "5m"
                })
        }
    );
}

before(async () => {
    await connectTestDatabase("identity_phase_iii");

    await initializeIdentityModels();

    server = app.listen(0, "127.0.0.1");

    await new Promise((resolve, reject) => {
        if (server.listening) {
            resolve();
        } else {
            server.once("listening", resolve);
            server.once("error", reject);
        }
    });

    baseURL =
        `http://127.0.0.1:${server.address().port}/api/v1`;

    const administrator = await User.create({
        name: "Phase III Test Administrator",
        email: uniqueEmail("admin"),
        passwordHash: await hashPassword(password),
        role: "ADMIN",
        isActive: true
    });

    admin = {
        user: {
            id: String(administrator._id),
            role: administrator.role,
            email: administrator.email
        },
        token: await login(administrator.email)
    };

    advisor = await register(
        "ADVISOR",
        "advisor"
    );

    otherAdvisor = await register(
        "ADVISOR",
        "other-advisor"
    );

    specialist = await register(
        "MARKETING_SPECIALIST",
        "specialist"
    );

    otherSpecialist = await register(
        "MARKETING_SPECIALIST",
        "other-specialist"
    );
});

after(async () => {
    try {
        if (server) {
            await new Promise(resolve =>
                server.close(resolve)
            );
        }
    } finally {
        await disconnectTestDatabase();
    }
});

test("JWT without expiration is rejected", async () => {
    const token = signCustomToken(specialist, {
        noExpiration: true
    });

    const result = await request(
        "GET",
        "/auth/me",
        undefined,
        token
    );

    assertError(result, 401, "INVALID_TOKEN");
});

test("JWT without token version is rejected", async () => {
    const token = signCustomToken(specialist, {
        omit: ["tokenVersion"]
    });

    const result = await request(
        "GET",
        "/auth/me",
        undefined,
        token
    );

    assertError(result, 401, "INVALID_TOKEN");
});

test("JWT with a negative token version is rejected", async () => {
    const token = signCustomToken(specialist, {
        payload: {
            tokenVersion: -1
        }
    });

    const result = await request(
        "GET",
        "/auth/me",
        undefined,
        token
    );

    assertError(result, 401, "INVALID_TOKEN");
});

test("JWT with a non-integer token version is rejected", async () => {
    const token = signCustomToken(specialist, {
        payload: {
            tokenVersion: 0.5
        }
    });

    const result = await request(
        "GET",
        "/auth/me",
        undefined,
        token
    );

    assertError(result, 401, "INVALID_TOKEN");
});

test("JWT without a role is rejected", async () => {
    const token = signCustomToken(specialist, {
        omit: ["role"]
    });

    const result = await request(
        "GET",
        "/auth/me",
        undefined,
        token
    );

    assertError(result, 401, "INVALID_TOKEN");
});

test("JWT with a role different from the stored role is rejected", async () => {
    const token = signCustomToken(specialist, {
        payload: {
            role: "ADMIN"
        }
    });

    const result = await request(
        "GET",
        "/auth/me",
        undefined,
        token
    );

    assertError(result, 401, "INVALID_TOKEN");
});

test("JWT signed with an incorrect secret is rejected", async () => {
    const token = signCustomToken(specialist, {
        secret: randomUUID()
    });

    const result = await request(
        "GET",
        "/auth/me",
        undefined,
        token
    );

    assertError(result, 401, "INVALID_TOKEN");
});

test("JWT with an incorrect issuer is rejected", async () => {
    const token = signCustomToken(specialist, {
        issuer: "untrusted-issuer"
    });

    const result = await request(
        "GET",
        "/auth/me",
        undefined,
        token
    );

    assertError(result, 401, "INVALID_TOKEN");
});

test("JWT with an incorrect audience is rejected", async () => {
    const token = signCustomToken(specialist, {
        audience: "untrusted-audience"
    });

    const result = await request(
        "GET",
        "/auth/me",
        undefined,
        token
    );

    assertError(result, 401, "INVALID_TOKEN");
});

test("JWT using an unapproved algorithm is rejected", async () => {
    const token = signCustomToken(specialist, {
        algorithm: "HS384"
    });

    const result = await request(
        "GET",
        "/auth/me",
        undefined,
        token
    );

    assertError(result, 401, "INVALID_TOKEN");
});

test("Expired JWT is rejected", async () => {
    const token = signCustomToken(specialist, {
        expiresIn: -60
    });

    const result = await request(
        "GET",
        "/auth/me",
        undefined,
        token
    );

    assertError(result, 401, "INVALID_TOKEN");
});

test("Advisor can retrieve their own private profile", async () => {
    const result = await request(
        "GET",
        "/advisors/me",
        undefined,
        advisor.token
    );

    assert.equal(result.status, 200);

    assert.equal(
        result.body.data.id,
        advisor.advisorProfile.id
    );

    assert.equal(
        result.body.data.userId,
        advisor.user.id
    );

    assert.equal(result.body.data.isPublic, false);
});

test("Private advisor profile endpoint requires authentication", async () => {
    const result = await request(
        "GET",
        "/advisors/me"
    );

    assertError(result, 401);
});

test("Specialist cannot retrieve a private advisor profile", async () => {
    const result = await request(
        "GET",
        "/advisors/me",
        undefined,
        specialist.token
    );

    assertError(result, 403);
});

test("Administrator cannot use advisor-only profile endpoint", async () => {
    const result = await request(
        "GET",
        "/advisors/me",
        undefined,
        admin.token
    );

    assertError(result, 403);
});

test("Private advisor profile is hidden from the public directory", async () => {
    const directory = await request(
        "GET",
        "/advisors"
    );

    assert.equal(directory.status, 200);

    assert.ok(
        !directory.body.data.some(
            profile =>
                profile.id === advisor.advisorProfile.id
        )
    );

    const details = await request(
        "GET",
        `/advisors/${advisor.advisorProfile.id}`
    );

    assertError(details, 404);
});

test("Advisor cannot modify another advisor's private profile", async () => {
    const result = await request(
        "PATCH",
        `/advisors/${otherAdvisor.advisorProfile.id}`,
        {
            bio: "Unauthorized modification"
        },
        advisor.token
    );

    assertError(result, 403);

    const stored = await AdvisorProfile.findById(
        otherAdvisor.advisorProfile.id
    );

    assert.equal(
        stored.bio,
        "Private test profile"
    );
});

test("Changing public visibility updates directory availability", async () => {
    const profileId = advisor.advisorProfile.id;

    const published = await request(
        "PATCH",
        `/advisors/${profileId}`,
        { isPublic: true },
        advisor.token
    );

    assert.equal(published.status, 200);

    const publicProfile = await request(
        "GET",
        `/advisors/${profileId}`
    );

    assert.equal(publicProfile.status, 200);

    const unpublished = await request(
        "PATCH",
        `/advisors/${profileId}`,
        { isPublic: false },
        advisor.token
    );

    assert.equal(unpublished.status, 200);

    const hidden = await request(
        "GET",
        `/advisors/${profileId}`
    );

    assertError(hidden, 404);

    const ownProfile = await request(
        "GET",
        "/advisors/me",
        undefined,
        advisor.token
    );

    assert.equal(ownProfile.status, 200);
    assert.equal(ownProfile.body.data.isPublic, false);
});

test("Concurrent registration cannot create duplicate users or profiles", async () => {
    const email = uniqueEmail("concurrent");

    const input = {
        name: "Concurrent Advisor",
        email,
        password,
        role: "ADVISOR"
    };

    const results = await Promise.all([
        request("POST", "/auth/register", input),
        request("POST", "/auth/register", input)
    ]);

    assert.deepEqual(
        results.map(result => result.status).sort(),
        [201, 409]
    );

    assertError(
        results.find(result => result.status === 409),
        409,
        "DUPLICATE_EMAIL"
    );

    const users = await User.find({ email });

    assert.equal(users.length, 1);

    const profiles = await AdvisorProfile.countDocuments({
        userId: users[0]._id
    });

    assert.equal(profiles, 1);
});

test("Concurrent email changes cannot create duplicate accounts", async () => {
    const first = await register(
        "MARKETING_SPECIALIST",
        "email-first"
    );

    const second = await register(
        "MARKETING_SPECIALIST",
        "email-second"
    );

    const email = uniqueEmail("shared-email");

    const results = await Promise.all([
        request(
            "PATCH",
            "/auth/me",
            {
                email,
                currentPassword: password
            },
            first.token
        ),
        request(
            "PATCH",
            "/auth/me",
            {
                email,
                currentPassword: password
            },
            second.token
        )
    ]);

    assert.deepEqual(
        results.map(result => result.status).sort(),
        [200, 409]
    );

    assertError(
        results.find(result => result.status === 409),
        409,
        "DUPLICATE_EMAIL"
    );

    assert.equal(
        await User.countDocuments({ email }),
        1
    );
});

test("Concurrent password changes cannot both succeed", async () => {
    const account = await register(
        "MARKETING_SPECIALIST",
        "password-race"
    );

    const candidates = [
        "NewPassword123!",
        "AnotherPassword456!"
    ];

    const results = await Promise.all(
        candidates.map(newPassword =>
            request(
                "PATCH",
                "/auth/me/password",
                {
                    currentPassword: password,
                    newPassword
                },
                account.token
            )
        )
    );

    const successful = results.filter(
        result => result.status === 200
    );

    assert.equal(successful.length, 1);

    const rejected = results.find(
        result => result.status !== 200
    );

    assert.ok(
        [401, 409].includes(rejected.status)
    );

    const oldToken = await request(
        "GET",
        "/auth/me",
        undefined,
        account.token
    );

    assertError(oldToken, 401);

    const winner = results.findIndex(
        result => result.status === 200
    );

    const newToken = await login(
        account.user.email,
        candidates[winner]
    );

    assert.ok(newToken);

    const stored = await User.findById(
        account.user.id
    ).select("+tokenVersion");

    assert.equal(stored.tokenVersion, 1);
});

test("Invitation requires exactly one recipient identifier", async () => {
    const result = await request(
        "POST",
        "/advisor-invitations",
        {
            specialistUserId: specialist.user.id,
            specialistEmail: specialist.user.email
        },
        advisor.token
    );

    assertError(result, 400);
});

test("Invitation without a recipient is rejected", async () => {
    const result = await request(
        "POST",
        "/advisor-invitations",
        {},
        advisor.token
    );

    assertError(result, 400);
});

test("Concurrent invitations cannot create duplicate active relationships", async () => {
    const recipient = await register(
        "MARKETING_SPECIALIST",
        "duplicate-invitation"
    );

    const input = {
        specialistUserId: recipient.user.id
    };

    const results = await Promise.all([
        request(
            "POST",
            "/advisor-invitations",
            input,
            advisor.token
        ),
        request(
            "POST",
            "/advisor-invitations",
            input,
            advisor.token
        )
    ]);

    assert.deepEqual(
        results.map(result => result.status).sort(),
        [201, 409]
    );

    assertError(
        results.find(result => result.status === 409),
        409,
        "DUPLICATE_ASSIGNMENT"
    );

    const count =
        await AdvisorSpecialistAssignment.countDocuments({
            advisorId: advisor.advisorProfile.id,
            specialistUserId: recipient.user.id,
            status: {
                $in: ["PENDING", "ACCEPTED"]
            }
        });

    assert.equal(count, 1);
});

test("Inactive specialists cannot receive invitations", async () => {
    const recipient = await register(
        "MARKETING_SPECIALIST",
        "inactive-specialist"
    );

    const deactivated = await request(
        "PATCH",
        `/admin/users/${recipient.user.id}/status`,
        { isActive: false },
        admin.token
    );

    assert.equal(deactivated.status, 200);

    const result = await request(
        "POST",
        "/advisor-invitations",
        {
            specialistUserId: recipient.user.id
        },
        advisor.token
    );

    assertError(result, 400, "INVALID_SPECIALIST");
});

test("Invitation from an inactive advisor cannot be accepted", async () => {
    const owner = await register(
        "ADVISOR",
        "inactive-advisor"
    );

    const invitation = await invite(
        owner,
        specialist
    );

    const deactivated = await request(
        "PATCH",
        `/admin/users/${owner.user.id}/status`,
        { isActive: false },
        admin.token
    );

    assert.equal(deactivated.status, 200);

    const result = await request(
        "POST",
        `/advisor-invitations/${invitation._id}/accept`,
        undefined,
        specialist.token
    );

    assertError(result, 409, "ADVISOR_UNAVAILABLE");

    const stored =
        await AdvisorSpecialistAssignment.findById(
            invitation._id
        );

    assert.equal(stored.status, "PENDING");
});

test("Relationship history requires authentication", async () => {
    const result = await request(
        "GET",
        "/advisor-assignments/history"
    );

    assertError(result, 401);
});

test("Administrator cannot use participant relationship history", async () => {
    const result = await request(
        "GET",
        "/advisor-assignments/history",
        undefined,
        admin.token
    );

    assertError(result, 403);
});

test("Relationship history contains all four relationship states", async () => {
    const owner = await register(
        "ADVISOR",
        "history-advisor"
    );

    const states = [
        "PENDING",
        "ACCEPTED",
        "DECLINED",
        "REVOKED"
    ];

    for (const status of states) {
        const recipient = await register(
            "MARKETING_SPECIALIST",
            "history-specialist"
        );

        const invitation = await invite(
            owner,
            recipient
        );

        if (status === "DECLINED") {
            const result = await request(
                "POST",
                `/advisor-invitations/${invitation._id}/decline`,
                undefined,
                recipient.token
            );

            assert.equal(result.status, 200);
        }

        if (
            status === "ACCEPTED" ||
            status === "REVOKED"
        ) {
            const result = await request(
                "POST",
                `/advisor-invitations/${invitation._id}/accept`,
                undefined,
                recipient.token
            );

            assert.equal(result.status, 200);
        }

        if (status === "REVOKED") {
            const result = await request(
                "DELETE",
                `/advisor-assignments/${invitation._id}`,
                undefined,
                owner.token
            );

            assert.equal(result.status, 200);
        }
    }

    const history = await request(
        "GET",
        "/advisor-assignments/history",
        undefined,
        owner.token
    );

    assert.equal(history.status, 200);

    assert.deepEqual(
        history.body.data.map(record => record.status).sort(),
        [...states].sort()
    );

    const pending = await request(
        "GET",
        "/advisor-invitations",
        undefined,
        owner.token
    );

    assert.equal(pending.status, 200);
    assert.equal(pending.body.data.length, 1);
    assert.equal(pending.body.data[0].status, "PENDING");

    const accepted = await request(
        "GET",
        "/advisor-assignments",
        undefined,
        owner.token
    );

    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.data.length, 1);
    assert.equal(accepted.body.data[0].status, "ACCEPTED");
});

test("Advisor relationship history is isolated by ownership", async () => {
    const invitation = await invite(
        advisor,
        otherSpecialist
    );

    const history = await request(
        "GET",
        "/advisor-assignments/history",
        undefined,
        otherAdvisor.token
    );

    assert.equal(history.status, 200);

    assert.ok(
        !history.body.data.some(
            record => record._id === invitation._id
        )
    );

    assert.ok(
        history.body.data.every(
            record =>
                record.advisorId === otherAdvisor.advisorProfile.id
        )
    );
});

test("Specialist relationship history is isolated by ownership", async () => {
    const owner = await register(
        "ADVISOR",
        "history-owner"
    );

    const invitation = await invite(
        owner,
        specialist
    );

    const history = await request(
        "GET",
        "/advisor-assignments/history",
        undefined,
        otherSpecialist.token
    );

    assert.equal(history.status, 200);

    assert.ok(
        !history.body.data.some(
            record => record._id === invitation._id
        )
    );

    assert.ok(
        history.body.data.every(
            record =>
                record.specialistUserId === otherSpecialist.user.id
        )
    );
});

test("Only one concurrent invitation response can succeed", async () => {
    const owner = await register(
        "ADVISOR",
        "response-advisor"
    );

    const invitation = await invite(
        owner,
        specialist
    );

    const results = await Promise.all([
        request(
            "POST",
            `/advisor-invitations/${invitation._id}/accept`,
            undefined,
            specialist.token
        ),
        request(
            "POST",
            `/advisor-invitations/${invitation._id}/decline`,
            undefined,
            specialist.token
        )
    ]);

    assert.deepEqual(
        results.map(result => result.status).sort(),
        [200, 409]
    );

    const stored =
        await AdvisorSpecialistAssignment.findById(
            invitation._id
        );

    assert.ok(
        ["ACCEPTED", "DECLINED"].includes(
            stored.status
        )
    );
});

test("Revoking a relationship removes collaboration authorization", async () => {
    const owner = await register(
        "ADVISOR",
        "revocation-advisor"
    );

    const invitation = await invite(
        owner,
        specialist
    );

    const accepted = await request(
        "POST",
        `/advisor-invitations/${invitation._id}/accept`,
        undefined,
        specialist.token
    );

    assert.equal(accepted.status, 200);

    assert.equal(
        await authorizationService.hasAcceptedAssignment(
            owner.advisorProfile.id,
            specialist.user.id
        ),
        true
    );

    const revoked = await request(
        "DELETE",
        `/advisor-assignments/${invitation._id}`,
        undefined,
        owner.token
    );

    assert.equal(revoked.status, 200);

    assert.equal(
        await authorizationService.hasAcceptedAssignment(
            owner.advisorProfile.id,
            specialist.user.id
        ),
        false
    );

    const history = await request(
        "GET",
        "/advisor-assignments/history",
        undefined,
        specialist.token
    );

    assert.equal(history.status, 200);

    assert.ok(
        history.body.data.some(
            record =>
                record._id === invitation._id &&
                record.status === "REVOKED"
        )
    );
});