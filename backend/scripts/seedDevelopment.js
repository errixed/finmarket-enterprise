import mongoose from "mongoose";

import config, {
    validateConfiguration
} from "../src/config.js";

import connectDatabase from "../src/config/database.js";

import initializeIdentityModels from "../src/config/initialize-identity-models.js";

import User from "../src/modules/identity/models/User.js";

import AdvisorProfile from "../src/modules/identity/models/AdvisorProfile.js";

import {
    identityService
} from "../src/modules/identity/identityService.js";

import {
    ROLES
} from "../src/modules/identity/identityConstants.js";

import {
    hashPassword,
    verifyPassword
} from "../src/modules/identity/passwordService.js";

import logError from "../src/utils/logError.js";
import {
    seedBusinessFixtures
} from "./seedBusinessFixtures.js";

const password = process.env.DEV_SEED_PASSWORD;

const accounts = [
    {
        name: "Development Administrator",
        email: "admin@example.com",
        role: ROLES.ADMIN,
        isActive: true
    },
    {
        name: "James Wilson",
        email: "advisor@example.com",
        role: ROLES.ADVISOR,
        isActive: true,
        profile: {
            specialties: [
                "Retirement Planning",
                "Investment Planning",
                "Financial Planning"
            ],
            consultationTypes: [
                "ONLINE",
                "IN_PERSON",
                "PHONE"
            ],
            bio: "James specializes in retirement planning, long-term financial strategies and investment education. He helps clients establish financial goals and develop personalized plans.",
            isPublic: true
        }
    },
    {
        name: "Sarah Mitchell",
        email: "advisor2@example.com",
        role: ROLES.ADVISOR,
        isActive: true,
        profile: {
            specialties: [
                "Wealth Management",
                "Estate Planning",
                "Tax Planning"
            ],
            consultationTypes: [
                "ONLINE",
                "IN_PERSON"
            ],
            bio: "Sarah helps individuals and families manage their wealth, prepare for retirement and develop long-term financial plans.",
            isPublic: true
        }
    },
    {
        name: "Michael Brown",
        email: "specialist@example.com",
        role: ROLES.MARKETING_SPECIALIST,
        isActive: true
    },
    {
        name: "Emily Davis",
        email: "specialist2@example.com",
        role: ROLES.MARKETING_SPECIALIST,
        isActive: true
    },
    {
        name: "Daniel Martin",
        email: "inactive@example.com",
        role: ROLES.MARKETING_SPECIALIST,
        isActive: false
    }
];

function validateSeedEnvironment() {
    if (config.NODE_ENV !== "development") {
        throw new Error(
            "Development seeding is only permitted in development."
        );
    }

    if (process.env.ALLOW_DEV_SEED !== "true") {
        throw new Error(
            "ALLOW_DEV_SEED must be explicitly enabled."
        );
    }

    if (
        typeof password !== "string" ||
        password.length < 12 ||
        Buffer.byteLength(password) > 1024 ||
        /^replace_/i.test(password)
    ) {
        throw new Error(
            "DEV_SEED_PASSWORD must contain at least 12 characters."
        );
    }

    if (
        process.env.DELIVERY_EMAIL_PROVIDER !== "mock" ||
        process.env.DELIVERY_FACEBOOK_PROVIDER !== "mock"
    ) {
        throw new Error(
            "Development seeding requires mock delivery providers."
        );
    }
}

async function validateDatabase() {
    const databaseName = mongoose.connection.name;

    const allowedDatabases = [
        "finmarket_enterprise",
        "finmarket_dev",
        "finmarket_enterprise_dev",
        "finmarket_seed_test"
    ];

    if (!allowedDatabases.includes(databaseName)) {
        throw new Error(
            `Seeding is not permitted for database: ${databaseName}`
        );
    }
    if (
        process.env.RESET_DEV_FIXTURES === "true" &&
        databaseName !== "finmarket_seed_test"
    ) {
        throw new Error(
            "Fixture reset is only permitted in finmarket_seed_test."
        );
    }
}

async function createDirectUser(account) {
    return User.create({
        name: account.name,
        email: account.email,
        role: account.role,
        passwordHash: await hashPassword(password),
        isActive: account.isActive
    });
}
async function createRegisteredUser(account) {
    const registration = {
        name: account.name,
        email: account.email,
        password,
        role: account.role
    };

    if (account.role === ROLES.ADVISOR) {
        registration.profile = account.profile;
    }

    const result = await identityService.register(
        registration
    );

    return User.findById(result.user.id);
}

async function getAccountResult(account, user, action) {
    const storedUser = await User.findById(
        user._id
    ).select("+passwordHash");

    const passwordMatches = await verifyPassword(
        password,
        storedUser.passwordHash
    );

    const profile =
        user.role === ROLES.ADVISOR
            ? await AdvisorProfile.findOne({
                userId: user._id
            })
            : null;

    if (
        user.role === ROLES.ADVISOR &&
        !profile
    ) {
        throw new Error(
            `Advisor profile is missing for ${user.email}.`
        );
    }

    return {
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.isActive
            ? "ACTIVE"
            : "INACTIVE",
        userId: String(user._id),
        advisorId: profile
            ? String(profile._id)
            : "-",
        passwordMatches,
        action
    };
}

async function seedAccount(account) {
    const existing = await User.findOne({
        email: account.email
    });

    if (existing) {
        if (existing.role !== account.role) {
            throw new Error(
                `Existing account has an unexpected role: ${account.email}`
            );
        }

        if (existing.isActive !== account.isActive) {
            throw new Error(
                `Existing account status differs: ${account.email}`
            );
        }

        return getAccountResult(
            account,
            existing,
            "SKIPPED"
        );
    }

    const user =
        account.role === ROLES.ADMIN ||
            !account.isActive
            ? await createDirectUser(account)
            : await createRegisteredUser(account);

    return getAccountResult(
        account,
        user,
        "CREATED"
    );
}

async function main() {
    validateConfiguration();
    validateSeedEnvironment();

    await connectDatabase(config.MONGO_URI);
    await validateDatabase();
    await initializeIdentityModels();

    const results = [];

    for (const account of accounts) {
        const result = await seedAccount(account);

        results.push(result);
    }
    const fixtureSummary =
        await seedBusinessFixtures(results);

    console.log(
        "\nDevelopment business fixtures initialized.\n"
    );

    console.table(
        fixtureSummary.map(item => ({
            Category: item.category,
            Records: item.count,
            Expected: item.expected
        }))
    );
    console.log(
        "\nDevelopment account seeding completed.\n"
    );

    console.table(
        results.map(result => ({
            Email: result.email,
            Role: result.role,
            Status: result.status,
            Action: result.action,
            PasswordMatches: result.passwordMatches
        }))
    );

    console.table(
        results
            .filter(result => result.role === ROLES.ADVISOR)
            .map(result => ({
                Name: result.name,
                UserID: result.userId,
                AdvisorID: result.advisorId
            }))
    );

    const mismatchedPasswords = results.filter(
        result => !result.passwordMatches
    );

    if (mismatchedPasswords.length > 0) {
        console.warn(
            "Some existing accounts use different passwords. No existing passwords were changed."
        );
    }
}

try {
    await main();
} catch (error) {
    logError("Development seeding failed:", error);

    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}