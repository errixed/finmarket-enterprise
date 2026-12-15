import mongoose from "mongoose";
import Lead from "../../leads/models/Lead.js";
import Campaign from "../../campaigns/models/Campaign.js";
import User from "../../identity/models/User.js";
import AdvisorProfile from "../../identity/models/AdvisorProfile.js";
import AdvisorSpecialistAssignment from "../../identity/models/AdvisorSpecialistAssignment.js";
import leadRepository from "../../leads/leadRepository.js";
import campaignService from "../../campaigns/campaignService.js";
import { enqueueEvent } from "../../automation/outbox/index.js";

const { Types } = mongoose;

const isDbConnected = () => mongoose.connection.readyState === 1;

const normalizeId = (value) => (value ? String(value) : null);

const defaultEventListeners = new Set();

const EVENT_ID_PREFIX = Object.freeze({
    DELIVERY_QUEUED: "delivery-queued",
    DELIVERY_SENT: "delivery-sent",
    DELIVERY_FAILED: "delivery-failed"
});

export const buildDeliveryEventId = (eventType, deliveryJob) => {
    const prefix = EVENT_ID_PREFIX[eventType] ?? "delivery-event";
    const jobId = String(deliveryJob._id);

    if (eventType === "DELIVERY_QUEUED") {
        return `${prefix}:${jobId}`;
    }

    const attempt = Number.isInteger(deliveryJob.attempts) && deliveryJob.attempts > 0
        ? deliveryJob.attempts
        : 1;

    return `${prefix}:${jobId}:attempt-${attempt}`;
};

export const buildDeliveryEventEnvelope = (
    eventType,
    deliveryJob,
    { ownerUserId, extra = {} } = {}
) => {
    const metadata = {
        deliveryJobId: String(deliveryJob._id),
        advisorId: String(deliveryJob.advisorId),
        leadId: deliveryJob.leadId ? String(deliveryJob.leadId) : null,
        channel: deliveryJob.channel,
        deliveryStatus: deliveryJob.deliveryStatus,
        provider: deliveryJob.provider ?? null,
        simulated: Boolean(deliveryJob.simulated),
        attempts: Number(deliveryJob.attempts ?? 0)
    };

    if (deliveryJob.campaignId) {
        metadata.campaignId = String(deliveryJob.campaignId);
    }

    if (extra.source) {
        metadata.source = String(extra.source);
    }

    if (eventType === "DELIVERY_SENT") {
        metadata.hasProviderMessageId = Boolean(deliveryJob.providerMessageId);
    }

    if (eventType === "DELIVERY_FAILED") {
        metadata.outcomeUncertain = Boolean(deliveryJob.outcomeUncertain);
    }

    const occurredAt =
        eventType === "DELIVERY_SENT" && deliveryJob.sentAt
            ? new Date(deliveryJob.sentAt).toISOString()
            : eventType === "DELIVERY_FAILED" && deliveryJob.lastAttemptAt
              ? new Date(deliveryJob.lastAttemptAt).toISOString()
              : deliveryJob.createdAt
                ? new Date(deliveryJob.createdAt).toISOString()
                : new Date().toISOString();

    return {
        eventId: buildDeliveryEventId(eventType, deliveryJob),
        eventType,
        entityType: "DELIVERY_JOB",
        entityId: String(deliveryJob._id),
        ownerId: String(ownerUserId),
        ...(deliveryJob.campaignId
            ? { campaignId: String(deliveryJob.campaignId) }
            : {}),
        metadata,
        occurredAt
    };
};

export const defaultDeliveryContracts = {
    async findLeadById(leadId) {
        if (!leadId) return null;

        if (isDbConnected() && Types.ObjectId.isValid(leadId)) {
            const dbLead = await Lead.findById(leadId).lean();
            if (dbLead) return dbLead;
        }

        const fallbackLead = await Promise.resolve(
            leadRepository.findById(String(leadId))
        );
        return fallbackLead ?? null;
    },

    async findCampaignById(campaignId, fallbackAdvisorId = null) {
        if (!campaignId) return null;

        if (isDbConnected() && Types.ObjectId.isValid(campaignId)) {
            const dbCampaign = await Campaign.findById(campaignId).lean();
            if (dbCampaign) return dbCampaign;
        }

        if (fallbackAdvisorId) {
            try {
                return await campaignService.getCampaign({
                    advisorId: String(fallbackAdvisorId),
                    campaignId: String(campaignId)
                });
            } catch {
                return null;
            }
        }

        return null;
    },

    async findUserById(userId) {
        if (!isDbConnected() || !Types.ObjectId.isValid(userId)) {
            return null;
        }

        const user = await User.findById(userId)
            .select("_id role isActive")
            .lean();
        return user
            ? {
                  _id: String(user._id),
                  role: user.role,
                  isActive: user.isActive !== false
              }
            : null;
    },

    async findAdvisorUserId(advisorId, { session } = {}) {
        if (!isDbConnected() || !Types.ObjectId.isValid(advisorId)) {
            return null;
        }

        const query = AdvisorProfile.findById(advisorId).select("userId");
        if (session) {
            query.session(session);
        }

        const profile = await query.lean();
        return profile?.userId ? String(profile.userId) : null;
    },

    async hasAcceptedAssignment(advisorId, specialistUserId) {
        if (
            !isDbConnected() ||
            !Types.ObjectId.isValid(advisorId) ||
            !Types.ObjectId.isValid(specialistUserId)
        ) {
            return false;
        }

        const [advisorProfile, specialistUser] = await Promise.all([
            AdvisorProfile.findById(advisorId).lean(),
            User.findById(specialistUserId).lean()
        ]);

        if (!advisorProfile || !specialistUser) {
            return false;
        }

        if (
            !specialistUser.isActive ||
            specialistUser.role !== "MARKETING_SPECIALIST"
        ) {
            return false;
        }

        const advisorUser = await User.findById(advisorProfile.userId).lean();
        if (!advisorUser || !advisorUser.isActive || advisorUser.role !== "ADVISOR") {
            return false;
        }

        const assignment = await AdvisorSpecialistAssignment.findOne({
            advisorId: new Types.ObjectId(String(advisorId)),
            specialistUserId: new Types.ObjectId(String(specialistUserId)),
            status: "ACCEPTED"
        }).lean();

        return Boolean(assignment);
    },

    async isSpecialistAssignedToCampaign(campaign, specialistUserId) {
        if (!campaign || !specialistUserId) return false;

        const assigned = Array.isArray(campaign.assignedSpecialistIds)
            ? campaign.assignedSpecialistIds
            : [];

        return assigned.some((id) => normalizeId(id) === String(specialistUserId));
    },

    async listAuthorizedCampaignIdsForSpecialist(specialistUserId) {
        if (!isDbConnected() || !Types.ObjectId.isValid(specialistUserId)) {
            return [];
        }

        const specialistObjectId = new Types.ObjectId(String(specialistUserId));

        const acceptedAssignments = await AdvisorSpecialistAssignment.find({
            specialistUserId: specialistObjectId,
            status: "ACCEPTED"
        }).lean();

        if (acceptedAssignments.length === 0) {
            return [];
        }

        const acceptedAdvisorIds = acceptedAssignments.map((a) => a.advisorId);

        const campaigns = await mongoose.connection
            .collection("campaigns")
            .find({
                advisorId: { $in: acceptedAdvisorIds },
                assignedSpecialistIds: {
                    $in: [specialistObjectId, String(specialistUserId)]
                }
            })
            .project({ _id: 1 })
            .toArray();

        return campaigns.map((c) => String(c._id));
    },

    async isLeadInCampaignAudience(campaign, lead) {
        if (!campaign || !lead) return false;

        if (normalizeId(lead.advisorId) !== normalizeId(campaign.advisorId)) {
            return false;
        }

        if (Array.isArray(campaign.eligibleLeadIds)) {
            return campaign.eligibleLeadIds.some(
                (id) => normalizeId(id) === normalizeId(lead._id)
            );
        }

        if (campaign.audience && typeof campaign.audience === "object") {
            const interests = Array.isArray(campaign.audience.interests)
                ? campaign.audience.interests
                : [];
            const leadStatuses = Array.isArray(campaign.audience.leadStatuses)
                ? campaign.audience.leadStatuses
                : [];

            const interestMatches =
                interests.length === 0 ||
                interests.some(
                    (item) =>
                        String(item).trim().toLowerCase() ===
                        String(lead.interest ?? "").trim().toLowerCase()
                );

            const statusMatches =
                leadStatuses.length === 0 ||
                leadStatuses.includes(lead.status);

            return interestMatches && statusMatches;
        }

        try {
            const audience = await campaignService.getAudience({
                advisorId: String(campaign.advisorId),
                campaignId: String(campaign._id)
            });

            return audience.recipients.some(
                (recipient) => normalizeId(recipient._id) === normalizeId(lead._id)
            );
        } catch {
            return false;
        }
    },

    async enqueueOutboxEvent(event, { session } = {}) {
        return enqueueEvent(event, { session });
    },

    async emitDeliveryEvent(eventType, deliveryJob, extra = {}, options = {}) {
        const ownerUserId =
            options.ownerUserId ??
            (await this.findAdvisorUserId(deliveryJob.advisorId)) ??
            String(deliveryJob.advisorId);

        const event =
            options.event ??
            buildDeliveryEventEnvelope(eventType, deliveryJob, {
                ownerUserId,
                extra
            });

        for (const listener of defaultEventListeners) {
            try {
                await listener(event);
            } catch {
                // Automation listeners must not break delivery processing.
            }
        }

        return event;
    }
};

let activeContracts = { ...defaultDeliveryContracts };

export const getDeliveryContracts = () => activeContracts;

export const setDeliveryContracts = (overrides = {}) => {
    activeContracts = {
        ...defaultDeliveryContracts,
        ...overrides
    };
    return activeContracts;
};

export const resetDeliveryContracts = () => {
    activeContracts = { ...defaultDeliveryContracts };
    return activeContracts;
};

export const registerDeliveryEventListener = (listener) => {
    if (typeof listener === "function") {
        defaultEventListeners.add(listener);
    }
    return () => defaultEventListeners.delete(listener);
};