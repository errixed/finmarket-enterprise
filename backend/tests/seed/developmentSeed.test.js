import {
    describe,
    it,
    before,
    after
} from "node:test";

import assert from "node:assert/strict";

import {
    execFileSync
} from "node:child_process";

import {
    fileURLToPath
} from "node:url";

import mongoose from "mongoose";

import User from "../../src/modules/identity/models/User.js";
import AdvisorProfile from "../../src/modules/identity/models/AdvisorProfile.js";
import AdvisorSpecialistAssignment from "../../src/modules/identity/models/AdvisorSpecialistAssignment.js";
import Lead from "../../src/modules/leads/models/Lead.js";
import Template from "../../src/modules/campaigns/models/Template.js";
import Campaign from "../../src/modules/campaigns/models/Campaign.js";
import DeliveryJob from "../../src/modules/delivery/models/DeliveryJob.js";
import AutomationRule from "../../src/modules/automation/models/AutomationRule.js";
import ActivityEvent from "../../src/modules/automation/models/ActivityEvent.js";
import AutomationExecution from "../../src/modules/automation/models/AutomationExecution.js";

import {
    fixtureId,
    getFixtureSummary
} from "../../scripts/seedBusinessFixtures.js";

const testUri = process.env.SEED_TEST_MONGO_URI;

const seedScript = fileURLToPath(
    new URL(
        "../../scripts/seedDevelopment.js",
        import.meta.url
    )
);

function runSeed(overrides = {}) {
    return execFileSync(
        process.execPath,
        [seedScript],
        {
            encoding: "utf8",
            env: {
                ...process.env,
                NODE_ENV: "development",
                MONGO_URI: testUri,
                ALLOW_DEV_SEED: "true",
                DEV_SEED_PASSWORD: "SeedTestPassword123!",
                DELIVERY_EMAIL_PROVIDER: "mock",
                DELIVERY_FACEBOOK_PROVIDER: "mock",
                RESET_DEV_FIXTURES: "false",
                ...overrides
            },
            stdio: [
                "ignore",
                "pipe",
                "pipe"
            ],
            timeout: 60000
        }
    );
}

async function getCounts() {
    return {
        users: await User.countDocuments(),
        advisors: await AdvisorProfile.countDocuments(),
        relationships:
            await AdvisorSpecialistAssignment.countDocuments(),
        leads: await Lead.countDocuments(),
        templates: await Template.countDocuments(),
        campaigns: await Campaign.countDocuments(),
        deliveries: await DeliveryJob.countDocuments(),
        rules: await AutomationRule.countDocuments(),
        events: await ActivityEvent.countDocuments(),
        executions:
            await AutomationExecution.countDocuments()
    };
}

describe(
    "Development seed integration",
    {
        skip: !testUri,
        concurrency: false
    },
    () => {
        before(async () => {
            await mongoose.connect(testUri);

            if (
                mongoose.connection.name !== "finmarket_seed_test"
            ) {
                await mongoose.disconnect();

                throw new Error(
                    "Seed tests require finmarket_seed_test."
                );
            }

            const collections =
                await mongoose.connection.db
                    .listCollections()
                    .toArray();

            for (const collection of collections) {
                if (collection.name.startsWith("system.")) {
                    continue;
                }

                const count =
                    await mongoose.connection.db
                        .collection(collection.name)
                        .countDocuments();

                assert.equal(
                    count,
                    0,
                    "Seed integration tests require an empty test database."
                );
            }

            runSeed();
        });

        after(async () => {
            await mongoose.disconnect();
        });

        it("creates the required fixture counts", async () => {
            assert.deepEqual(
                await getCounts(),
                {
                    users: 6,
                    advisors: 2,
                    relationships: 4,
                    leads: 8,
                    templates: 3,
                    campaigns: 7,
                    deliveries: 6,
                    rules: 3,
                    events: 4,
                    executions: 2
                }
            );
        });

        it("creates the required account roles", async () => {
            assert.equal(
                await User.countDocuments({
                    role: "ADMIN",
                    isActive: true
                }),
                1
            );

            assert.equal(
                await User.countDocuments({
                    role: "ADVISOR",
                    isActive: true
                }),
                2
            );

            assert.equal(
                await User.countDocuments({
                    role: "MARKETING_SPECIALIST",
                    isActive: true
                }),
                2
            );

            assert.equal(
                await User.countDocuments({
                    isActive: false
                }),
                1
            );
        });

        it("creates every relationship status", async () => {
            const statuses =
                await AdvisorSpecialistAssignment
                    .distinct("status");

            assert.deepEqual(
                new Set(statuses),
                new Set([
                    "PENDING",
                    "ACCEPTED",
                    "DECLINED",
                    "REVOKED"
                ])
            );
        });

        it("creates every lead lifecycle status", async () => {
            const statuses =
                await Lead.distinct("status");

            assert.deepEqual(
                new Set(statuses),
                new Set([
                    "NEW",
                    "CONTACTED",
                    "CONSULTATION_REQUESTED",
                    "CONVERTED"
                ])
            );
        });

        it("creates consent and unsubscribe scenarios", async () => {
            assert.ok(
                await Lead.exists({
                    marketingConsent: true,
                    consentRecordedAt: { $ne: null },
                    unsubscribedAt: null
                })
            );

            assert.ok(
                await Lead.exists({
                    marketingConsent: false,
                    consentRecordedAt: null
                })
            );

            assert.ok(
                await Lead.exists({
                    marketingConsent: false,
                    unsubscribedAt: { $ne: null }
                })
            );
        });

        it("isolates leads between advisors", async () => {
            const profiles =
                await AdvisorProfile.find();

            const counts = [];

            for (const profile of profiles) {
                counts.push(
                    await Lead.countDocuments({
                        advisorId: profile._id
                    })
                );
            }

            assert.deepEqual(
                counts.sort((a, b) => a - b),
                [2, 6]
            );
        });

        it("creates both template channels", async () => {
            assert.deepEqual(
                new Set(
                    await Template.distinct("channel")
                ),
                new Set(["EMAIL", "FACEBOOK"])
            );
        });

        it("creates every campaign status", async () => {
            assert.deepEqual(
                new Set(
                    await Campaign.distinct("status")
                ),
                new Set([
                    "DRAFT",
                    "SCHEDULED",
                    "ACTIVE",
                    "COMPLETED",
                    "CANCELLED"
                ])
            );
        });

        it("assigns a specialist with an accepted relationship", async () => {
            const campaign = await Campaign.findById(
                fixtureId("campaigns:active")
            );

            assert.equal(
                campaign.assignedSpecialistIds.length,
                1
            );

            const relationship =
                await AdvisorSpecialistAssignment.findOne({
                    advisorId: campaign.advisorId,
                    specialistUserId:
                        campaign.assignedSpecialistIds[0],
                    status: "ACCEPTED"
                });

            assert.ok(relationship);
        });

        it("links campaign templates to the correct advisor", async () => {
            const campaigns =
                await Campaign.find();

            for (const campaign of campaigns) {
                const template =
                    await Template.findById(
                        campaign.templateId
                    );

                assert.ok(template);

                assert.equal(
                    String(template.advisorId),
                    String(campaign.advisorId)
                );

                assert.equal(
                    template.channel,
                    campaign.channel
                );
            }
        });

        it("creates mock delivery records", async () => {
            const deliveries =
                await DeliveryJob.find();

            for (const delivery of deliveries) {
                assert.equal(
                    delivery.simulated,
                    true
                );

                assert.ok(
                    [
                        "MOCK_EMAIL",
                        "MOCK_FACEBOOK"
                    ].includes(delivery.provider)
                );
            }

            assert.deepEqual(
                new Set(
                    deliveries.map(
                        delivery => delivery.deliveryStatus
                    )
                ),
                new Set([
                    "PENDING",
                    "SENT",
                    "FAILED",
                    "CANCELLED"
                ])
            );
        });

        it("links email deliveries to consenting leads", async () => {
            const deliveries =
                await DeliveryJob.find({
                    channel: "EMAIL"
                });

            for (const delivery of deliveries) {
                const lead =
                    await Lead.findById(delivery.leadId);

                assert.ok(lead);

                assert.equal(
                    String(lead.advisorId),
                    String(delivery.advisorId)
                );

                assert.equal(
                    lead.email,
                    delivery.recipientEmail
                );

                assert.equal(
                    lead.marketingConsent,
                    true
                );

                assert.equal(
                    lead.unsubscribedAt,
                    null
                );
            }
        });

        it("creates enabled and disabled automation rules", async () => {
            assert.equal(
                await AutomationRule.countDocuments({
                    enabled: true
                }),
                2
            );

            assert.equal(
                await AutomationRule.countDocuments({
                    enabled: false
                }),
                1
            );
        });

        it("uses User IDs for automation owners", async () => {
            const rules = await AutomationRule.find();

            for (const rule of rules) {
                const owner = await User.findById(
                    rule.ownerId
                );

                assert.ok(owner);
                assert.equal(owner.role, "ADVISOR");

                const profile =
                    await AdvisorProfile.findOne({
                        userId: owner._id
                    });

                const campaign =
                    await Campaign.findById(
                        rule.campaignId
                    );

                assert.equal(
                    String(campaign.advisorId),
                    String(profile._id)
                );
            }
        });

        it("does not create pending automation events", async () => {
            const events =
                await ActivityEvent.find();

            for (const event of events) {
                assert.equal(
                    event.source,
                    "SIMULATION"
                );

                assert.equal(
                    event.processingStatus,
                    "PROCESSED"
                );
            }
        });

        it("links executions to existing events and rules", async () => {
            const executions =
                await AutomationExecution.find();

            for (const execution of executions) {
                const event =
                    await ActivityEvent.findOne({
                        eventId: execution.eventId
                    });

                const rule =
                    await AutomationRule.findById(
                        execution.automationRuleId
                    );

                assert.ok(event);
                assert.ok(rule);

                assert.equal(
                    execution.simulated,
                    true
                );

                assert.equal(
                    execution.status,
                    "SIMULATED"
                );

                assert.equal(
                    String(event.ownerId),
                    String(execution.ownerId)
                );
            }
        });

        it("preserves record counts when rerun", async () => {
            const before = await getCounts();

            runSeed();

            assert.deepEqual(
                await getCounts(),
                before
            );
        });

        it("preserves existing account passwords", async () => {
            const before = await User.findOne({
                email: "advisor@example.com"
            }).select("+passwordHash");

            runSeed({
                DEV_SEED_PASSWORD:
                    "DifferentTestPassword123!"
            });

            const after = await User.findOne({
                email: "advisor@example.com"
            }).select("+passwordHash");

            assert.equal(
                after.passwordHash,
                before.passwordHash
            );
        });

        it("preserves edited fixtures during normal reruns", async () => {
            const id = fixtureId("leads:new");

            await Lead.findByIdAndUpdate(
                id,
                {
                    name: "Updated Development Lead"
                },
                {
                    runValidators: true
                }
            );

            runSeed();

            const lead = await Lead.findById(id);

            assert.equal(
                lead.name,
                "Updated Development Lead"
            );
        });

        it("refuses production execution", () => {
            assert.throws(() => {
                runSeed({
                    NODE_ENV: "production"
                });
            });
        });

        it("requires explicit seeding permission", () => {
            assert.throws(() => {
                runSeed({
                    ALLOW_DEV_SEED: "false"
                });
            });
        });

        it("refuses non-mock delivery providers", () => {
            assert.throws(() => {
                runSeed({
                    DELIVERY_EMAIL_PROVIDER: "gmail"
                });
            });
        });

        it("supports explicit fixture reset", async () => {
            runSeed({
                RESET_DEV_FIXTURES: "true"
            });

            const lead = await Lead.findById(
                fixtureId("leads:new")
            );

            assert.equal(
                lead.name,
                "Oliver Thompson"
            );

            const summary =
                await getFixtureSummary();

            for (const item of summary) {
                assert.equal(
                    item.count,
                    item.expected
                );
            }

            assert.equal(
                await User.countDocuments(),
                6
            );
        });

        it("refuses reset when unrelated records exist", async () => {
            const profile =
                await AdvisorProfile.findOne();

            const unrelatedLead = await Lead.create({
                advisorId: profile._id,
                name: "Unrelated Test Lead",
                email: "unrelated@finmarket.example",
                interest: "Financial Planning",
                source: "MANUAL"
            });

            try {
                assert.throws(() => {
                    runSeed({
                        RESET_DEV_FIXTURES: "true"
                    });
                });

                assert.ok(
                    await Lead.exists({
                        _id: unrelatedLead._id
                    })
                );
            } finally {
                await Lead.deleteOne({
                    _id: unrelatedLead._id
                });
            }
        });
    }
);