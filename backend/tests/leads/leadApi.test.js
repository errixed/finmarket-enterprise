import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import app from "../../src/app.js";
import Lead from "../../src/modules/leads/models/Lead.js";
import OutboxEvent from "../../src/modules/automation/models/OutboxEvent.js";
import { runInTransaction } from "../../src/utils/runInTransaction.js";
import { buildLeadEvent, publishLeadEvent } from "../../src/modules/leads/leadEvents.js";
import { findMarketingEligibleLeads, findLeadForDelivery } from "../../src/modules/leads/leadService.js";
import campaigns from "../../src/modules/campaigns/campaignService.js";
import * as delivery from "../../src/modules/delivery/services/deliveryService.js";
import { defaultDeliveryContracts } from "../../src/modules/delivery/contracts/deliveryContracts.js";
import { validateRecipientConsentAndEligibility } from "../../src/modules/delivery/services/deliveryEligibility.js";
import { randomUUID } from "node:crypto";
import {
    connectTestDatabase,
    disconnectTestDatabase
} from "../helpers/testDatabase.js";

import initializeIdentityModels from "../../src/config/initialize-identity-models.js";
let server;
let base;
let advisorToken;
let advisorUserId;
let advisorEmail;
let secondAdvisorToken;
let secondAdvisorId;
let specialistToken;

const sample = {
    advisorId: null,
    name: "Jane Example",
    email: " JANE@EXAMPLE.COM ",
    interest: "Retirement planning"
};

before(async () => {
    await connectTestDatabase("leads");

    await initializeIdentityModels();
    await Promise.all([Lead.init(), OutboxEvent.init()]);

    server = await new Promise(resolve => {
        const s = app.listen(
            0,
            "127.0.0.1",
            () => resolve(s)
        );
    });

    base =
        `http://127.0.0.1:${server.address().port}/api/v1`;

    const email =
        `lead-advisor-${randomUUID()}@example.com`;

    const password = "TestPassword123!";

    const registration = await fetch(
        `${base}/auth/register`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: "Lead Test Advisor",
                email,
                password,
                role: "ADVISOR"
            })
        }
    );

    assert.equal(registration.status, 201);

    const registered = await registration.json();
    advisorUserId = registered.data.user.id;
    advisorEmail = email;

    sample.advisorId =
        registered.data.advisorProfile.id;

    const login = await fetch(
        `${base}/auth/login`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password
            })
        }
    );

    assert.equal(login.status, 200);

    const authenticated = await login.json();

    advisorToken = authenticated.data.token;

    const secondEmail = `lead-advisor-second-${randomUUID()}@example.com`;
    const secondRegistration = await fetch(`${base}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "Second Lead Test Advisor",
            email: secondEmail,
            password,
            role: "ADVISOR"
        })
    });
    assert.equal(secondRegistration.status, 201);
    secondAdvisorId = (await secondRegistration.json()).data.advisorProfile.id;
    const secondLogin = await fetch(`${base}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: secondEmail, password })
    });
    assert.equal(secondLogin.status, 200);
    secondAdvisorToken = (await secondLogin.json()).data.token;

    const specialistRegistration = await fetch(`${base}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "Lead Test Specialist",
            email: `lead-specialist-${randomUUID()}@example.com`,
            password,
            role: "MARKETING_SPECIALIST"
        })
    });
    assert.equal(specialistRegistration.status, 201);
    const specialistEmail = (await specialistRegistration.json()).data.user.email;
    const specialistLogin = await fetch(`${base}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: specialistEmail, password })
    });
    assert.equal(specialistLogin.status, 200);
    specialistToken = (await specialistLogin.json()).data.token;
});

after(async () => {
    if (server) {
        await new Promise(resolve => {
            server.close(resolve);
        });
    }

    await disconnectTestDatabase();
});
async function request(
    path,
    method = "GET",
    body = undefined,
    token = advisorToken
) {
    const response = await fetch(base + path, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token
                ? {
                    Authorization: `Bearer ${token}`
                }
                : {})
        },
        ...(body !== undefined
            ? { body: JSON.stringify(body) }
            : {})
    });

    return {
        status: response.status,
        body: await response.json()
    };
}
test("create, normalize, read, filter and update leads through HTTP", async () => {
    const created = await request("/leads", "POST", { ...sample, marketingConsent: true });
    assert.equal(created.status, 201);
    const lead = created.body.data;
    assert.equal(lead.email, "jane@example.com");
    assert.equal(lead.status, "NEW");
    assert.ok(lead.consentRecordedAt);
    assert.equal(lead.unsubscribedAt, null);
    assert.equal((await request(`/leads/${lead._id}`)).body.data.name, sample.name);
    const listed = await request("/leads?status=NEW&marketingConsent=true&search=jane&interest=retirement&advisorId=" + sample.advisorId);
    assert.equal(listed.body.pagination.total, 1);
    assert.equal(listed.body.data[0]._id, lead._id);
    const updated = await request(`/leads/${lead._id}`, "PATCH", { status: "CONTACTED", marketingConsent: false });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.status, "CONTACTED");
    assert.ok(updated.body.data.unsubscribedAt);
    assert.equal(updated.body.data.createdAt, lead.createdAt);
    const restored = await request(`/leads/${lead._id}`, "PATCH", { marketingConsent: true });
    assert.equal(restored.body.data.unsubscribedAt, null);
    assert.equal((await request("/leads?status=CONVERTED")).body.pagination.total, 0);
});

test("default consent is false and records support pagination", async () => {
    const created = await request("/leads", "POST", { ...sample, email: "second@example.com" });
    assert.equal(created.body.data.marketingConsent, false);
    assert.equal(created.body.data.consentRecordedAt, null);
    const result = await request("/leads?limit=1&page=2");
    assert.equal(result.body.data.length, 1);
    assert.equal(result.body.pagination.total, 2);
});

test("reject invalid create fields rather than silently casting values", async () => {
    for (const input of [{}, { ...sample, email: "bad" }, { ...sample, marketingConsent: "false" }, { ...sample, marketingConsent: 1 }, { ...sample, advisorId: "bad" }, { ...sample, status: "INVALID" }, { ...sample, name: " " }, { ...sample, source: "INVALID" }, { ...sample, consentRecordedAt: "2026-01-01" }, { ...sample, phone: 123 }, []]) {
        const result = await request("/leads", "POST", input);
        assert.equal(result.status, 400, JSON.stringify(input));
        assert.equal(result.body.success, false);
    }
});

test("reject invalid filters and report missing records", async () => {
    for (const query of ["status=INVALID", "marketingConsent=yes", "page=0", "limit=101", "page=1.2", "source=INVALID", "advisorId=bad", "status=NEW&status=CONTACTED", "unknown=1"]) {
        assert.equal((await request(`/leads?${query}`)).status, 400, query);
    }
    assert.equal((await request("/leads/bad")).status, 400);
    assert.equal((await request("/leads/507f1f77bcf86cd799439099")).status, 404);
    assert.equal((await request("/leads/507f1f77bcf86cd799439099", "PATCH", { name: "Missing" })).status, 404);
});

test("invalid updates do not mutate stored records; health remains available", async () => {
    const created = await request("/leads", "POST", { ...sample, email: "third@example.com" });
    const path = `/leads/${created.body.data._id}`;
    for (const input of [{}, { status: "BAD" }, { marketingConsent: "true" }, { _id: "507f1f77bcf86cd799439099" }, { email: null }]) assert.equal((await request(path, "PATCH", input)).status, 400);
    assert.deepEqual((await request(path)).body.data, created.body.data);
    assert.equal((await request("/health")).status, 200);
});

test("only active consent withdrawal records an unsubscribe timestamp", async () => {
    const created = await request("/leads", "POST", { ...sample, email: "never@example.com", marketingConsent: false });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.unsubscribedAt, null);
    const path = `/leads/${created.body.data._id}`;
    const never = await request(path, "PATCH", { marketingConsent: false });
    assert.equal(never.body.data.unsubscribedAt, null);
    await request(path, "PATCH", { marketingConsent: true });
    const withdrawn = await request(path, "PATCH", { marketingConsent: false });
    assert.ok(withdrawn.body.data.unsubscribedAt);
    const repeated = await request(path, "PATCH", { marketingConsent: false });
    assert.equal(repeated.body.data.unsubscribedAt, withdrawn.body.data.unsubscribedAt);
    const regranted = await request(path, "PATCH", { marketingConsent: true });
    assert.equal(regranted.body.data.unsubscribedAt, null);
});

test("lead access is authenticated and scoped to the advisor profile", async () => {
    const created = await request("/leads", "POST", {
        ...sample,
        email: "private-record@example.com"
    });
    assert.equal(created.status, 201);

    assert.equal((await request("/leads", "GET", undefined, null)).status, 401);
    assert.equal((await request("/leads", "GET", undefined, specialistToken)).status, 403);
    assert.equal((await request(`/leads/${created.body.data._id}`, "GET", undefined, secondAdvisorToken)).status, 404);
    assert.equal((await request(`/leads?advisorId=${sample.advisorId}`, "GET", undefined, secondAdvisorToken)).status, 403);
    assert.equal((await request("/leads", "POST", {
        ...sample,
        advisorId: sample.advisorId,
        email: "spoofed-owner@example.com"
    }, secondAdvisorToken)).status, 403);
});

test("duplicate contacts are scoped to an advisor and lifecycle order is enforced", async () => {
    const email = "shared-contact@example.com";
    const first = await request("/leads", "POST", { ...sample, email });
    assert.equal(first.status, 201);
    assert.equal((await request("/leads", "POST", { ...sample, email: email.toUpperCase() })).status, 409);

    const second = await request("/leads", "POST", {
        ...sample,
        advisorId: secondAdvisorId,
        email
    }, secondAdvisorToken);
    assert.equal(second.status, 201);

    const firstPath = `/leads/${first.body.data._id}`;
    assert.equal((await request(firstPath, "PATCH", { status: "CONVERTED" })).status, 400);
    assert.equal((await request(firstPath, "PATCH", { status: "CONTACTED" })).status, 200);
    assert.equal((await request(firstPath, "PATCH", { status: "CONSULTATION_REQUESTED" })).status, 200);
    assert.equal((await request(firstPath, "PATCH", { status: "CONVERTED" })).status, 200);
    assert.equal((await request(firstPath, "PATCH", { status: "CONTACTED" })).status, 400);
});


test("committed lead events use owner User ID, unique stable IDs and no contact details", async () => {
    const input = {...sample, email: "events@example.com", phone: "555-0001", notes: "Synthetic private note"};
    const created = await request("/leads", "POST", input);
    assert.equal(created.status, 201);
    const lead = created.body.data;
    const path = `/leads/${lead._id}`;
    const events = () => OutboxEvent.find({"payload.entityId": lead._id}).lean();
    assert.equal((await events()).length, 1);
    assert.equal((await request("/leads", "POST", input)).status, 409);
    assert.equal((await request(path, "PATCH", {status: "CONVERTED"})).status, 400);
    assert.equal((await events()).length, 1);
    assert.equal((await request(path, "PATCH", {status: "CONTACTED"})).status, 200);
    assert.equal((await request(path, "PATCH", {status: "CONSULTATION_REQUESTED"})).status, 200);
    assert.equal((await request(path, "PATCH", {status: "CONSULTATION_REQUESTED", notes: "Updated"})).status, 200);
    const recorded = await events();
    assert.equal(recorded.length, 4);
    assert.equal(recorded.filter(event => event.eventType === "CONSULTATION_REQUESTED").length, 1);
    assert.equal(new Set(recorded.map(event => event.eventId)).size, 4);
    for (const event of recorded) {
        assert.equal(event.payload.ownerId, advisorUserId);
        assert.notEqual(event.payload.ownerId, sample.advisorId);
        assert.ok(event.payload.occurredAt);
        assert.doesNotMatch(JSON.stringify(event.payload), /events@example|555-0001|Synthetic private note/);
    }
});

test("business and outbox writes roll back together and retry IDs are stable", async () => {
    const document = new Lead({...sample, email: "rollback@example.com"});
    const entityId = String(document._id);
    const now = new Date();
    const event = buildLeadEvent("LEAD_CREATED", document, advisorUserId, now);
    await assert.rejects(runInTransaction(async session => {
        await document.save({session});
        await publishLeadEvent("LEAD_CREATED", document, advisorUserId, now, session);
        throw new Error("intentional test rollback");
    }), /intentional test rollback/);
    assert.equal(await Lead.countDocuments({_id: entityId}), 0);
    assert.equal(await OutboxEvent.countDocuments({eventId: event.eventId}), 0);
    assert.equal(buildLeadEvent("LEAD_CREATED", document, advisorUserId, now).eventId, event.eventId);
    const first = await runInTransaction(async session => {
        const retryDocument = new Lead({...sample, _id: entityId, email: "rollback@example.com"});
        await retryDocument.save({session});
        return publishLeadEvent("LEAD_CREATED", retryDocument, advisorUserId, now, session);
    });
    const repeated = await runInTransaction(session => publishLeadEvent("LEAD_CREATED", document, advisorUserId, now, session));
    assert.equal(first.duplicate, false);
    assert.equal(repeated.duplicate, true);
    assert.equal(await OutboxEvent.countDocuments({eventId: event.eventId}), 1);
});

test("withdrawal and archival block marketing eligibility, preserve history and reject unrelated roles", async () => {
    const created = await request("/leads", "POST", {...sample,email:"archive@example.com",marketingConsent:true});
    assert.equal(created.status, 201);
    const id = created.body.data._id;
    const path = `/leads/${id}`;
    const campaign = {advisorId:sample.advisorId, eligibleLeadIds:[id]};
    const checkDelivery = () => validateRecipientConsentAndEligibility({
        channel:"EMAIL",leadId:id,campaign,contracts:defaultDeliveryContracts
    });
    assert.ok(await checkDelivery());
    assert.equal((await request(path, "DELETE", undefined, null)).status,401);
    assert.equal((await request(path, "DELETE", undefined, specialistToken)).status,403);
    assert.equal((await request(path, "DELETE", undefined, secondAdvisorToken)).status,404);
    const withdrawal = await request(path,"PATCH",{marketingConsent:false});
    assert.ok(withdrawal.body.data.unsubscribedAt);
    await assert.rejects(checkDelivery(), error=>error.code==="MARKETING_CONSENT_REQUIRED");
    assert.equal((await request(path,"PATCH",{marketingConsent:true})).status,200);
    const removal = await request(path,"DELETE");
    assert.equal(removal.status,200);
    assert.ok(removal.body.data.archivedAt);
    assert.equal(removal.body.data.marketingConsent,false);
    assert.ok(removal.body.data.unsubscribedAt);
    assert.equal((await request(path,"DELETE")).body.data.archivedAt,removal.body.data.archivedAt);
    assert.equal((await request(path,"PATCH",{marketingConsent:true})).status,409);
    assert.equal((await request("/leads?search=archive@example.com")).body.pagination.total,0);
    assert.equal((await request("/leads?archived=true&search=archive@example.com")).body.pagination.total,1);
    assert.equal((await request(path)).body.data.archivedAt,removal.body.data.archivedAt);
    assert.equal(await findLeadForDelivery(id,sample.advisorId),null);
    assert.ok(!(await findMarketingEligibleLeads(sample.advisorId)).some(lead=>String(lead._id)===id));
    await assert.rejects(checkDelivery(),error=>error.code==="MARKETING_CONSENT_REQUIRED");
    assert.equal(await Lead.countDocuments({_id:id}),1);
    const login=await request("/auth/login","POST",{email:advisorEmail,password:"TestPassword123!"},null);
    assert.equal(login.status,200);
    assert.equal((await request(path,"GET",undefined,login.body.data.token)).body.data.archivedAt,removal.body.data.archivedAt);
});

test("archiving a lead blocks an already queued mock email at processing time", async () => {
    const advisorId = sample.advisorId;
    const actor = { userId: advisorUserId, advisorId, role: "ADVISOR" };
    const options = { env: { DELIVERY_EMAIL_PROVIDER: "mock", DELIVERY_FACEBOOK_PROVIDER: "mock" } };
    const created = await request("/leads", "POST", {
        ...sample, email: "pending-archive@example.com", interest: "Archive eligibility test", marketingConsent: true
    });
    assert.equal(created.status, 201);
    const leadId = created.body.data._id;
    const template = await campaigns.createTemplate({
        advisorId, name: "Archive test template", channel: "EMAIL", subject: "Example", body: "Synthetic message."
    });
    const campaign = await campaigns.createCampaign({
        advisorId, title: "Archive eligibility campaign", strategy: "RETIREMENT_PLANNING",
        channel: "EMAIL", templateId: String(template._id),
        audience: { interests: ["Archive eligibility test"], leadStatuses: ["NEW"] }
    });
    const campaignId = String(campaign._id);
    await campaigns.updateCampaign({ advisorId, campaignId, payload: { status: "ACTIVE" } });
    const job = await delivery.queueDelivery({
        advisorId, campaignId, leadId, channel: "EMAIL",
        content: { subject: "Example", body: "Synthetic message." }
    }, actor, options);
    assert.equal(job.deliveryStatus, "PENDING");
    assert.equal((await request(`/leads/${leadId}`, "DELETE")).status, 200);
    assert.equal((await campaigns.getAudience({ advisorId, campaignId })).count, 0);
    await assert.rejects(
        delivery.processDelivery(String(job._id), actor, options),
        { statusCode: 403, code: "MARKETING_CONSENT_REQUIRED" }
    );
});
