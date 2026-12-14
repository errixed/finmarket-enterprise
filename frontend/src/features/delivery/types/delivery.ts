import type { Pagination } from "@/types/api";

export const DELIVERY_CHANNELS = ["EMAIL", "FACEBOOK"] as const;
export type DeliveryChannel = (typeof DELIVERY_CHANNELS)[number];

export const DELIVERY_STATUSES = [
    "PENDING",
    "PROCESSING",
    "SENT",
    "FAILED",
    "CANCELLED"
] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const DELIVERY_PROVIDERS = [
    "MOCK_EMAIL",
    "MOCK_FACEBOOK",
    "GMAIL_SMTP",
    "META_FACEBOOK"
] as const;
export type DeliveryProvider = (typeof DELIVERY_PROVIDERS)[number];

export type DeliveryContent = {
    subject: string;
    body: string;
};

export type DeliveryJob = {
    _id: string;
    advisorId: string;
    campaignId: string;
    leadId: string | null;
    createdByUserId: string | null;
    channel: DeliveryChannel;
    recipientEmail: string | null;
    recipientSummary?: string;
    content: DeliveryContent;
    deliveryStatus: DeliveryStatus;
    provider: DeliveryProvider | null;
    scheduledAt: string | null;
    processingStartedAt: string | null;
    lastAttemptAt: string | null;
    sentAt: string | null;
    providerMessageId: string | null;
    attempts: number;
    errorMessage: string | null;
    outcomeUncertain: boolean;
    idempotencyKey: string | null;
    simulated: boolean;
    createdAt: string;
    updatedAt: string;
};

export type DeliveryStatusCounts = Record<DeliveryStatus, number>;

export type ChannelProviderInfo = {
    provider: DeliveryProvider | null;
    mode: "MOCK" | "REAL";
    simulated: boolean;
    configured: boolean;
};

export type SafeProviderStatus = {
    email: ChannelProviderInfo;
    facebook: ChannelProviderInfo;
};

export type DeliveryListFilters = {
    campaignId?: string;
    channel?: DeliveryChannel | "";
    deliveryStatus?: DeliveryStatus | "";
    provider?: DeliveryProvider | "";
    createdFrom?: string;
    createdTo?: string;
    page?: number;
    limit?: number;
};

export type DeliveryListResult = {
    items: DeliveryJob[];
    pagination: Pagination;
    statusCounts: DeliveryStatusCounts;
    providerStatus: SafeProviderStatus | null;
};

export type DeliveryDetailResult = {
    job: DeliveryJob;
    providerStatus: SafeProviderStatus | null;
};

export type QueueDeliveryInput = {
    campaignId: string;
    leadId?: string | null;
    channel: DeliveryChannel;
    content: {
        subject?: string;
        body: string;
    };
    scheduledAt?: string | null;
    idempotencyKey?: string | null;
};

export type DeliveryCampaignOption = {
    _id: string;
    title: string;
    channel: DeliveryChannel;
    status: string;
    templateId: string | null;
    scheduledAt: string | null;
};

export type DeliveryRecipientOption = {
    leadId: string;
    label: string;
    detail?: string;
};

export type DeliveryTemplatePreview = {
    _id: string;
    name: string;
    channel: string;
    subject: string;
    body: string;
};

export const MAX_DELIVERY_RETRIES = 3;

export function createEmptyStatusCounts(): DeliveryStatusCounts {
    return {
        PENDING: 0,
        PROCESSING: 0,
        SENT: 0,
        FAILED: 0,
        CANCELLED: 0
    };
}

export function isScheduledInFuture(
    scheduledAt: string | null | undefined,
    nowMs = Date.now()
): boolean {
    if (!scheduledAt) return false;
    const parsed = new Date(scheduledAt).getTime();
    return Number.isFinite(parsed) && parsed > nowMs;
}

export function canProcessDelivery(job: DeliveryJob): boolean {
    return (
        job.deliveryStatus === "PENDING" &&
        !isScheduledInFuture(job.scheduledAt)
    );
}

export function canRetryDelivery(job: DeliveryJob): boolean {
    return (
        job.deliveryStatus === "FAILED" &&
        !job.outcomeUncertain &&
        !job.providerMessageId &&
        job.attempts < MAX_DELIVERY_RETRIES
    );
}

export function formatDeliveryProviderLabel(
    provider: DeliveryProvider | null | undefined
): string {
    switch (provider) {
        case "MOCK_EMAIL":
            return "Mock Email";
        case "MOCK_FACEBOOK":
            return "Mock Facebook";
        case "GMAIL_SMTP":
            return "Gmail SMTP";
        case "META_FACEBOOK":
            return "Meta Facebook";
        default:
            return "Unassigned";
    }
}

export function getRecipientDisplay(job: DeliveryJob): string {
    if (job.recipientSummary && job.recipientSummary.trim()) {
        return job.recipientSummary;
    }

    if (job.channel === "FACEBOOK") {
        return "Configured Facebook Page";
    }

    if (job.recipientEmail) {
        return job.recipientEmail;
    }

    return job.leadId ? "Authorized campaign lead" : "Unavailable";
}