import mongoose from "mongoose";
import { createHash } from "node:crypto";

import AdvisorSpecialistAssignment from "../src/modules/identity/models/AdvisorSpecialistAssignment.js";
import Lead from "../src/modules/leads/models/Lead.js";
import Campaign from "../src/modules/campaigns/models/Campaign.js";
import Template from "../src/modules/campaigns/models/Template.js";
import DeliveryJob from "../src/modules/delivery/models/DeliveryJob.js";
import AutomationRule from "../src/modules/automation/models/AutomationRule.js";
import ActivityEvent from "../src/modules/automation/models/ActivityEvent.js";
import AutomationExecution from "../src/modules/automation/models/AutomationExecution.js";

import {
    runInTransaction
} from "../src/utils/runInTransaction.js";

const FIXTURE_NAMESPACE = "finmarket-phase3-development-v1";

const FIXTURE_KEYS = {
    relationships: [
        "accepted",
        "pending",
        "declined",
        "revoked"
    ],
    leads: [
        "new",
        "contacted",
        "consultation",
        "converted",
        "no-consent",
        "unsubscribed",
        "second-advisor-new",
        "second-advisor-contacted"
    ],
    templates: [
        "email",
        "facebook",
        "second-advisor-email"
    ],
    campaigns: [
        "draft",
        "scheduled",
        "active",
        "completed",
        "cancelled",
        "facebook-active",
        "second-advisor-active"
    ],
    deliveries: [
        "pending",
        "sent",
        "failed",
        "cancelled",
        "facebook-sent",
        "second-advisor-sent"
    ],
    rules: [
        "enabled",
        "disabled",
        "second-advisor-enabled"
    ],
    events: [
        "campaign-activated",
        "lead-created",
        "delivery-sent",
        "second-advisor-campaign-activated"
    ],
    executions: [
        "campaign-notification",
        "second-advisor-notification"
    ]
};

export function fixtureId(key) {
    const hash = createHash("sha256")
        .update(`${FIXTURE_NAMESPACE}:${key}`)
        .digest("hex")
        .slice(0, 24);

    return new mongoose.Types.ObjectId(hash);
}

function getFixtureIds(category) {
    return FIXTURE_KEYS[category].map(key =>
        fixtureId(`${category}:${key}`)
    );
}

function getEventId(key) {
    return `${FIXTURE_NAMESPACE}:${key}`;
}

function dateFromNow(days) {
    return new Date(
        Date.now() + days * 24 * 60 * 60 * 1000
    );
}

async function ensureFixture(
    Model,
    category,
    key,
    values,
    session
) {
    const id = fixtureId(`${category}:${key}`);

    const existing = await Model
        .findById(id)
        .session(session);

    if (existing) {
        return existing;
    }

    const [created] = await Model.create(
        [{
            ...values,
            _id: id
        }],
        {
            session
        }
    );

    return created;
}

function getAccounts(results) {
    function findAccount(email) {
        const account = results.find(
            result => result.email === email
        );

        if (!account) {
            throw new Error(
                `Missing development account: ${email}`
            );
        }

        return account;
    }

    return {
        admin: findAccount("admin@example.com"),
        advisor: findAccount("advisor@example.com"),
        advisor2: findAccount("advisor2@example.com"),
        specialist: findAccount("specialist@example.com"),
        specialist2: findAccount("specialist2@example.com"),
        inactive: findAccount("inactive@example.com")
    };
}

async function seedRelationships(
    accounts,
    session
) {
    const {
        advisor,
        advisor2,
        specialist,
        specialist2
    } = accounts;

    const records = [
        {
            key: "accepted",
            advisorId: advisor.advisorId,
            specialistUserId: specialist.userId,
            status: "ACCEPTED",
            acceptedAt: dateFromNow(-10)
        },
        {
            key: "pending",
            advisorId: advisor.advisorId,
            specialistUserId: specialist2.userId,
            status: "PENDING"
        },
        {
            key: "declined",
            advisorId: advisor2.advisorId,
            specialistUserId: specialist.userId,
            status: "DECLINED"
        },
        {
            key: "revoked",
            advisorId: advisor2.advisorId,
            specialistUserId: specialist2.userId,
            status: "REVOKED",
            acceptedAt: dateFromNow(-20),
            revokedAt: dateFromNow(-5)
        }
    ];

    const relationships = {};

    for (const { key, ...values } of records) {
        relationships[key] = await ensureFixture(
            AdvisorSpecialistAssignment,
            "relationships",
            key,
            values,
            session
        );
    }

    return relationships;
}

async function seedLeads(accounts, session) {
    const records = [
        {
            key: "new",
            name: "Oliver Thompson",
            interest: "Retirement Planning",
            status: "NEW",
            marketingConsent: true,
            source: "WEBSITE"
        },
        {
            key: "contacted",
            name: "Charlotte Anderson",
            interest: "Investment Planning",
            status: "CONTACTED",
            marketingConsent: true,
            source: "FACEBOOK"
        },
        {
            key: "consultation",
            name: "William Parker",
            interest: "Retirement Planning",
            status: "CONSULTATION_REQUESTED",
            marketingConsent: true,
            source: "WEBSITE"
        },
        {
            key: "converted",
            name: "Sophia Roberts",
            interest: "Financial Planning",
            status: "CONVERTED",
            marketingConsent: true,
            source: "MANUAL"
        },
        {
            key: "no-consent",
            name: "Benjamin Clark",
            interest: "Retirement Planning",
            status: "NEW",
            marketingConsent: false,
            source: "MANUAL"
        },
        {
            key: "unsubscribed",
            name: "Isabella Lewis",
            interest: "Investment Planning",
            status: "CONTACTED",
            marketingConsent: false,
            unsubscribed: true,
            source: "WEBSITE"
        },
        {
            key: "second-advisor-new",
            secondAdvisor: true,
            name: "Lucas Walker",
            interest: "Wealth Management",
            status: "NEW",
            marketingConsent: true,
            source: "WEBSITE"
        },
        {
            key: "second-advisor-contacted",
            secondAdvisor: true,
            name: "Mia Hall",
            interest: "Estate Planning",
            status: "CONTACTED",
            marketingConsent: true,
            source: "MANUAL"
        }
    ];

    const leads = {};

    for (const record of records) {
        const {
            key,
            secondAdvisor,
            unsubscribed,
            ...values
        } = record;

        const account = secondAdvisor
            ? accounts.advisor2
            : accounts.advisor;

        leads[key] = await ensureFixture(
            Lead,
            "leads",
            key,
            {
                ...values,
                advisorId: account.advisorId,
                email: `${key}@finmarket.example`,
                consentRecordedAt:
                    values.marketingConsent || unsubscribed
                        ? dateFromNow(-14)
                        : null,
                unsubscribedAt: unsubscribed
                    ? dateFromNow(-3)
                    : null,
                notes: "Synthetic development fixture."
            },
            session
        );
    }

    return leads;
}

async function seedTemplates(accounts, session) {
    const records = [
        {
            key: "email",
            advisorId: accounts.advisor.advisorId,
            name: "Development Retirement Newsletter",
            channel: "EMAIL",
            subject: "Retirement planning information",
            body: "Explore retirement planning strategies and contact your advisor for additional information.",
            isActive: true
        },
        {
            key: "facebook",
            advisorId: accounts.advisor.advisorId,
            name: "Development Financial Education Post",
            channel: "FACEBOOK",
            body: "Learn more about financial planning and long-term financial goals.",
            isActive: true
        },
        {
            key: "second-advisor-email",
            advisorId: accounts.advisor2.advisorId,
            name: "Development Wealth Management Newsletter",
            channel: "EMAIL",
            subject: "Wealth management information",
            body: "Explore strategies for organizing your financial goals.",
            isActive: true
        }
    ];

    const templates = {};

    for (const { key, ...values } of records) {
        templates[key] = await ensureFixture(
            Template,
            "templates",
            key,
            values,
            session
        );
    }

    return templates;
}

async function seedCampaigns(
    accounts,
    relationships,
    templates,
    session
) {
    const specialistIds =
        relationships.accepted.status === "ACCEPTED"
            ? [accounts.specialist.userId]
            : [];

    const defaults = {
        advisorId: accounts.advisor.advisorId,
        description: "Synthetic development campaign.",
        strategy: "RETIREMENT_PLANNING",
        channel: "EMAIL",
        templateId: templates.email._id,
        audience: {
            interests: [],
            leadStatuses: []
        },
        assignedSpecialistIds: []
    };

    const records = [
        {
            key: "draft",
            title: "Development Draft Campaign",
            status: "DRAFT"
        },
        {
            key: "scheduled",
            title: "Development Scheduled Campaign",
            status: "SCHEDULED",
            scheduledAt: dateFromNow(7)
        },
        {
            key: "active",
            title: "Development Retirement Campaign",
            status: "ACTIVE",
            assignedSpecialistIds: specialistIds
        },
        {
            key: "completed",
            title: "Development Completed Campaign",
            status: "COMPLETED",
            completedAt: dateFromNow(-2)
        },
        {
            key: "cancelled",
            title: "Development Cancelled Campaign",
            status: "CANCELLED"
        },
        {
            key: "facebook-active",
            title: "Development Facebook Campaign",
            strategy: "INVESTMENT_EDUCATION",
            channel: "FACEBOOK",
            templateId: templates.facebook._id,
            status: "ACTIVE"
        },
        {
            key: "second-advisor-active",
            title: "Development Wealth Management Campaign",
            advisorId: accounts.advisor2.advisorId,
            strategy: "NEWSLETTER",
            templateId: templates["second-advisor-email"]._id,
            status: "ACTIVE"
        }
    ];

    const campaigns = {};

    for (const { key, ...values } of records) {
        campaigns[key] = await ensureFixture(
            Campaign,
            "campaigns",
            key,
            {
                ...defaults,
                ...values
            },
            session
        );
    }

    return campaigns;
}
async function seedDeliveries(
    accounts,
    leads,
    campaigns,
    session
) {
    const records = [
        {
            key: "pending",
            campaign: campaigns.active,
            lead: leads.new,
            account: accounts.advisor,
            status: "PENDING"
        },
        {
            key: "sent",
            campaign: campaigns.active,
            lead: leads.contacted,
            account: accounts.advisor,
            status: "SENT"
        },
        {
            key: "failed",
            campaign: campaigns.active,
            lead: leads.consultation,
            account: accounts.advisor,
            status: "FAILED"
        },
        {
            key: "cancelled",
            campaign: campaigns.cancelled,
            lead: leads.converted,
            account: accounts.advisor,
            status: "CANCELLED"
        },
        {
            key: "facebook-sent",
            campaign: campaigns["facebook-active"],
            lead: null,
            account: accounts.advisor,
            status: "SENT"
        },
        {
            key: "second-advisor-sent",
            campaign: campaigns["second-advisor-active"],
            lead: leads["second-advisor-new"],
            account: accounts.advisor2,
            status: "SENT"
        }
    ];

    const deliveries = {};

    for (const record of records) {
        const {
            key,
            campaign,
            lead,
            account,
            status
        } = record;

        const sent = status === "SENT";
        const failed = status === "FAILED";

        const provider =
            campaign.channel === "EMAIL"
                ? "MOCK_EMAIL"
                : "MOCK_FACEBOOK";

        deliveries[key] = await ensureFixture(
            DeliveryJob,
            "deliveries",
            key,
            {
                advisorId: account.advisorId,
                campaignId: campaign._id,
                leadId: lead?._id ?? null,
                createdByUserId: account.userId,
                channel: campaign.channel,
                recipientEmail: lead?.email ?? null,
                content: {
                    subject:
                        campaign.channel === "EMAIL"
                            ? "Development newsletter"
                            : "",
                    body: "Synthetic development communication."
                },
                deliveryStatus: status,
                provider,
                scheduledAt:
                    status === "PENDING"
                        ? dateFromNow(7)
                        : dateFromNow(-2),
                lastAttemptAt:
                    sent || failed
                        ? dateFromNow(-2)
                        : null,
                attempts: sent || failed ? 1 : 0,
                sentAt: sent
                    ? dateFromNow(-2)
                    : null,
                providerMessageId: sent
                    ? `${FIXTURE_NAMESPACE}-${key}`
                    : null,
                errorMessage: failed
                    ? "Simulated provider failure."
                    : null,
                idempotencyKey:
                    `${FIXTURE_NAMESPACE}:delivery:${key}`,
                simulated: true
            },
            session
        );
    }

    return deliveries;
}
async function seedAutomationRules(
    accounts,
    campaigns,
    session
) {
    const records = [
        {
            key: "enabled",
            ownerId: accounts.advisor.userId,
            name: "Development Campaign Activation Notification",
            description:
                "Creates a notification when a campaign is activated.",
            trigger: "CAMPAIGN_ACTIVATED",
            action: "CREATE_NOTIFICATION",
            campaignId: campaigns.active._id,
            delayMinutes: 0,
            enabled: true,
            allowSpecialistToggle: true
        },
        {
            key: "disabled",
            ownerId: accounts.advisor.userId,
            name: "Development Lead Follow-up",
            description:
                "Schedules a follow-up when a lead is created.",
            trigger: "LEAD_CREATED",
            action: "SCHEDULE_FOLLOW_UP",
            campaignId: campaigns.active._id,
            delayMinutes: 60,
            enabled: false,
            allowSpecialistToggle: false,
            actionConfig: {
                subject: "Following up",
                body: "Synthetic development follow-up."
            }
        },
        {
            key: "second-advisor-enabled",
            ownerId: accounts.advisor2.userId,
            name: "Development Wealth Campaign Notification",
            description:
                "Creates a notification for the second advisor.",
            trigger: "CAMPAIGN_ACTIVATED",
            action: "CREATE_NOTIFICATION",
            campaignId:
                campaigns["second-advisor-active"]._id,
            delayMinutes: 0,
            enabled: true,
            allowSpecialistToggle: false
        }
    ];

    const rules = {};

    for (const { key, ...values } of records) {
        rules[key] = await ensureFixture(
            AutomationRule,
            "rules",
            key,
            values,
            session
        );
    }

    return rules;
}
async function seedActivityEvents(
    accounts,
    leads,
    campaigns,
    deliveries,
    session
) {
    const records = [
        {
            key: "campaign-activated",
            ownerId: accounts.advisor.userId,
            eventType: "CAMPAIGN_ACTIVATED",
            entityType: "CAMPAIGN",
            entityId: campaigns.active._id,
            campaignId: campaigns.active._id,
            matchedRuleCount: 1
        },
        {
            key: "lead-created",
            ownerId: accounts.advisor.userId,
            eventType: "LEAD_CREATED",
            entityType: "LEAD",
            entityId: leads.new._id,
            campaignId: null,
            matchedRuleCount: 0
        },
        {
            key: "delivery-sent",
            ownerId: accounts.advisor.userId,
            eventType: "DELIVERY_SENT",
            entityType: "DELIVERY_JOB",
            entityId: deliveries.sent._id,
            campaignId: campaigns.active._id,
            matchedRuleCount: 0
        },
        {
            key: "second-advisor-campaign-activated",
            ownerId: accounts.advisor2.userId,
            eventType: "CAMPAIGN_ACTIVATED",
            entityType: "CAMPAIGN",
            entityId:
                campaigns["second-advisor-active"]._id,
            campaignId:
                campaigns["second-advisor-active"]._id,
            matchedRuleCount: 1
        }
    ];

    const events = {};

    for (const { key, ...values } of records) {
        const occurredAt = dateFromNow(-1);

        events[key] = await ensureFixture(
            ActivityEvent,
            "events",
            key,
            {
                ...values,
                eventId: getEventId(key),
                occurredAt,
                metadata: {},
                source: "SIMULATION",
                processingStatus: "PROCESSED",
                processedAt: occurredAt
            },
            session
        );
    }

    return events;
}
async function seedAutomationExecutions(
    events,
    rules,
    session
) {
    const records = [
        {
            key: "campaign-notification",
            event: events["campaign-activated"],
            rule: rules.enabled
        },
        {
            key: "second-advisor-notification",
            event:
                events["second-advisor-campaign-activated"],
            rule: rules["second-advisor-enabled"]
        }
    ];

    const executions = {};

    for (const { key, event, rule } of records) {
        executions[key] = await ensureFixture(
            AutomationExecution,
            "executions",
            key,
            {
                eventId: event.eventId,
                automationRuleId: rule._id,
                idempotencyKey:
                    `${event.eventId}:${rule._id}`,
                ownerId: rule.ownerId,
                campaignId: rule.campaignId,
                trigger: rule.trigger,
                action: rule.action,
                entityType: event.entityType,
                entityId: event.entityId,
                simulated: true,
                status: "SIMULATED",
                scheduledFor: event.occurredAt,
                attemptCount: 0,
                completedAt: event.processedAt,
                result: {
                    simulated: true,
                    message:
                        "Synthetic automation notification."
                }
            },
            session
        );
    }

    return executions;
}
const FIXTURE_MODELS = [
    ["executions", AutomationExecution],
    ["events", ActivityEvent],
    ["rules", AutomationRule],
    ["deliveries", DeliveryJob],
    ["campaigns", Campaign],
    ["templates", Template],
    ["leads", Lead],
    ["relationships", AdvisorSpecialistAssignment]
];

async function initializeFixtureModels() {
    for (const [, Model] of FIXTURE_MODELS) {
        await Model.init();
    }
}

async function resetBusinessFixtures(session) {
    if (mongoose.connection.name !== "finmarket_seed_test") {
        throw new Error(
            "Fixture reset is only permitted in finmarket_seed_test."
        );
    }

    for (const [category, Model] of FIXTURE_MODELS) {
        const unrelatedRecords = await Model
            .countDocuments({
                _id: {
                    $nin: getFixtureIds(category)
                }
            })
            .session(session);

        if (unrelatedRecords > 0) {
            throw new Error(
                `Reset refused: unrelated records exist in ${category}.`
            );
        }
    }

    for (const [category, Model] of FIXTURE_MODELS) {
        await Model.deleteMany(
            {
                _id: {
                    $in: getFixtureIds(category)
                }
            },
            {
                session
            }
        );
    }
}

export async function getFixtureSummary() {
    const summary = [];

    for (const [category, Model] of FIXTURE_MODELS) {
        const count = await Model.countDocuments({
            _id: {
                $in: getFixtureIds(category)
            }
        });

        summary.push({
            category,
            count,
            expected: FIXTURE_KEYS[category].length
        });
    }

    return summary;
}

export async function seedBusinessFixtures(
    accountResults
) {
    if (
        process.env.NODE_ENV !== "development" ||
        process.env.ALLOW_DEV_SEED !== "true"
    ) {
        throw new Error(
            "Business fixtures require explicit development mode."
        );
    }

    if (
        process.env.DELIVERY_EMAIL_PROVIDER !== "mock" ||
        process.env.DELIVERY_FACEBOOK_PROVIDER !== "mock"
    ) {
        throw new Error(
            "Business fixtures require mock delivery providers."
        );
    }
    const allowedDatabases = new Set([
        "finmarket_enterprise",
        "finmarket_dev",
        "finmarket_enterprise_dev",
        "finmarket_seed_test"
    ]);

    if (
        mongoose.connection.readyState !== 1 ||
        !allowedDatabases.has(mongoose.connection.name)
    ) {
        throw new Error(
            "Business fixtures require an approved development database."
        );
    }
    const accounts = getAccounts(accountResults);

    const reset =
        process.env.RESET_DEV_FIXTURES === "true";

    if (
        reset &&
        mongoose.connection.name !== "finmarket_seed_test"
    ) {
        throw new Error(
            "Reset is restricted to finmarket_seed_test."
        );
    }

    await initializeFixtureModels();

    await runInTransaction(async session => {
        if (reset) {
            await resetBusinessFixtures(session);
        }

        const relationships =
            await seedRelationships(
                accounts,
                session
            );

        const leads =
            await seedLeads(
                accounts,
                session
            );

        const templates =
            await seedTemplates(
                accounts,
                session
            );

        const campaigns =
            await seedCampaigns(
                accounts,
                relationships,
                templates,
                session
            );

        const deliveries =
            await seedDeliveries(
                accounts,
                leads,
                campaigns,
                session
            );

        const rules =
            await seedAutomationRules(
                accounts,
                campaigns,
                session
            );

        const events =
            await seedActivityEvents(
                accounts,
                leads,
                campaigns,
                deliveries,
                session
            );

        await seedAutomationExecutions(
            events,
            rules,
            session
        );
    });

    return getFixtureSummary();
}