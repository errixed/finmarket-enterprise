import mongoose from "mongoose";
import { runInTransaction } from "../../utils/runInTransaction.js";
import { enqueueEvent } from "../automation/outbox/index.js";
import Campaign from "./models/Campaign.js";
import Template from "./models/Template.js";
import AdvisorProfile from "../identity/models/AdvisorProfile.js";
import User from "../identity/models/User.js";
import {
    authorizationService
} from "../identity/authorizationService.js";
import { findMarketingEligibleLeads } from "../leads/leadService.js";

const plain = (document) =>
    document?.toObject({ flattenObjectIds: true }) ?? null;

const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const findAdvisor = (advisorId) =>
    AdvisorProfile.findById(advisorId).lean();

export const findAdvisorByUser = (userId) =>
    AdvisorProfile.findOne({ userId }).lean();

export const findUser = (userId) =>
    User.findOne({
        _id: userId,
        isActive: true
    }).select("_id name role").lean();
export const acceptedAdvisorIds = async (
    specialistUserId
) => {
    return authorizationService.getAcceptedAdvisorIds(
        String(specialistUserId)
    );
};

export const hasAcceptedRelationship = async (
    advisorId,
    specialistUserId
) => {
    return authorizationService.hasAcceptedAssignment(
        String(advisorId),
        String(specialistUserId)
    );
};
export async function createTemplate(data) {
    return plain(await Template.create(data));
}

async function publishCampaign(campaign, eventType, session) {
    const advisor = await AdvisorProfile.findById(campaign.advisorId).session(session).lean();
    if (!advisor) throw new Error("Campaign owner profile unavailable.");
    const entityId = String(campaign._id);
    await enqueueEvent({
        eventId: `${eventType}:${entityId}`,
        eventType, entityType: "CAMPAIGN", entityId,
        ownerId: String(advisor.userId), campaignId: entityId,
        occurredAt: campaign.updatedAt,
    }, { session });
}

export async function createCampaign(data) {
    const _id = new mongoose.Types.ObjectId();
    return runInTransaction(async session => {
        const [campaign] = await Campaign.create([{ ...data, _id }], { session });
        await publishCampaign(campaign, "CAMPAIGN_CREATED", session);
        if (campaign.status === "ACTIVE") {
            await publishCampaign(campaign, "CAMPAIGN_ACTIVATED", session);
        }
        return plain(campaign);
    });
}

export function listCampaigns({
    advisorId,
    status,
    specialistUserId,
    advisorIds
}) {
    const filter = {
        ...(advisorId
            ? { advisorId }
            : { advisorId: { $in: advisorIds ?? [] } }),
        ...(status ? { status } : {}),
        ...(specialistUserId
            ? { assignedSpecialistIds: specialistUserId }
            : {})
    };

    return Campaign.find(filter)
        .sort({ updatedAt: -1 })
        .lean();
}

export function findCampaign({ advisorId, campaignId }) {
    return Campaign.findOne({
        _id: campaignId,
        ...(advisorId ? { advisorId } : {})
    }).lean();
}

export async function updateCampaign({
    advisorId,
    campaignId,
    changes,
    version,
    specialistUserId,
    previousStatus
}) {
    const eventType = changes.status !== previousStatus ? ({ ACTIVE: "CAMPAIGN_ACTIVATED", COMPLETED: "CAMPAIGN_COMPLETED" })[changes.status] : undefined;
    const write = async session => {
    const updated = await Campaign.findOneAndUpdate(
        {
            _id: campaignId,
            advisorId,
            __v: version,
            ...(specialistUserId
                ? { assignedSpecialistIds: specialistUserId }
                : {})
        },
        {
            $set: changes,
            $inc: { __v: 1 }
        },
        {
            returnDocument: "after",
            runValidators: true,
            ...(session ? { session } : {})
        }
    ).lean();
    if (updated && eventType) await publishCampaign(updated, eventType, session);
    return updated;
    };
    return eventType ? runInTransaction(write) : write();
}

export function listTemplates({
    advisorId,
    channel,
    templateIds
}) {
    return Template.find({
        ...(advisorId ? { advisorId } : {}),
        ...(templateIds
            ? { _id: { $in: templateIds } }
            : {}),
        isActive: true,
        ...(channel ? { channel } : {})
    })
        .sort({ name: 1 })
        .lean();
}

export function findTemplate({ advisorId, templateId }) {
    return Template.findOne({
        _id: templateId,
        ...(advisorId ? { advisorId } : {}),
        isActive: true
    }).lean();
}

export function changeAssignment({
    advisorId,
    campaignId,
    userId,
    add
}) {
    return Campaign.findOneAndUpdate(
        {
            _id: campaignId,
            advisorId,
            assignedSpecialistIds: add
                ? { $ne: userId }
                : userId
        },
        {
            [add ? "$addToSet" : "$pull"]: {
                assignedSpecialistIds: userId
            },
            $inc: { __v: 1 }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    ).lean();
}

export async function findAudience({
    advisorId,
    interests = [],
    leadStatuses = []
}) {
    const filters = { status: { $in: ["NEW", "CONTACTED", "CONSULTATION_REQUESTED", "CONVERTED"] } };

    if (interests.length > 0) {
        filters.interest = {
            $in: interests.map(
                interest => new RegExp(
                    `^${escapeRegex(interest.trim())}$`,
                    "i"
                )
            )
        };
    }

    if (leadStatuses.length > 0) {
        filters.status = {
            $in: leadStatuses
        };
    }

    const leads = await findMarketingEligibleLeads(
        advisorId,
        filters
    );

    return leads
        .map(lead => ({
            _id: lead._id,
            name: lead.name,
            email: lead.email,
            interest: lead.interest,
            status: lead.status
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
}

export function listDueCampaigns(now, limit = 25) {
    return Campaign.find({ status: "SCHEDULED", scheduledAt: { $lte: now }, activationFailure: null })
        .sort({ scheduledAt: 1, _id: 1 }).limit(limit).lean();
}

export function recordActivationFailure(campaign, message) {
    return Campaign.updateOne({ _id: campaign._id, __v: campaign.__v, status: "SCHEDULED" },
        { $set: { activationFailure: message }, $inc: { __v: 1 } });
}
