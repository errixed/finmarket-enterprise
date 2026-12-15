import test from "node:test";
import assert from "node:assert/strict";
import { createCampaignAccess } from "../campaignAccess.js";
import { createCampaignService } from "../campaignService.js";
const advisorId = "100000000000000000000001";
const userId = "100000000000000000000002";
const campaignId = "100000000000000000000003";
const leadId = "100000000000000000000004";
const templateId = "100000000000000000000005";

test("recipient selection exposes IDs only and rechecks revoked access", async () => {
    let accepted = true;
    const campaign = { _id: campaignId, advisorId, assignedSpecialistIds: [userId] };
    const repo = { findUser: async () => ({ role: "MARKETING_SPECIALIST" }),
        findCampaign: async () => campaign, hasAcceptedRelationship: async () => accepted };
    const service = { getAudience: async () => ({ campaignId, count: 1,
        recipients: [{ _id: leadId, email: "test@example.invalid", name: "Fixture" }] }) };
    const access = createCampaignAccess(service, repo);
    assert.deepEqual(await access.recipients({ userId }, campaignId), { campaignId, count: 1, recipients: [{ leadId }] });
    accepted = false;
    await assert.rejects(access.recipients({ userId }, campaignId), { statusCode: 403 });
});

test("scheduled activation rejects stale claims and uses activation validation", async () => {
    const current = { _id: campaignId, advisorId, status: "SCHEDULED", scheduledAt: new Date(0), __v: 3,
        channel: "EMAIL", templateId, audience: { interests: [], leadStatuses: [] } };
    let writes = 0;
    const repo = { findCampaign: async () => current,
        findTemplate: async () => ({ channel: "EMAIL" }), findAudience: async () => [],
        updateCampaign: async () => { writes++; } };
    const service = createCampaignService(repo);
    const input = { advisorId, campaignId, payload: { status: "ACTIVE" } };
    await assert.rejects(service.updateCampaign({ ...input, dueVersion: 2 }), { statusCode: 409 });
    await assert.rejects(service.updateCampaign({ ...input, dueVersion: 3 }), /consenting/);
    assert.equal(writes, 0);
});
