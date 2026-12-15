import { apiClient } from "@/api/apiClient";
import { encodeResourceId } from "@/utils/identifiers";
import type { ApiSuccess, Pagination, QueryParams } from "@/types/api";
import type { Role } from "@/types/auth";
import { ROLES } from "@/types/auth";
import {
    createEmptyStatusCounts,
    type DeliveryCampaignOption,
    type DeliveryDetailResult,
    type DeliveryJob,
    type DeliveryListFilters,
    type DeliveryListResult,
    type DeliveryRecipientOption,
    type DeliveryStatusCounts,
    type DeliveryTemplatePreview,
    type QueueDeliveryInput,
    type SafeProviderStatus
} from "../types/delivery";

type DeliveryHistoryEnvelope = ApiSuccess<DeliveryJob[]> & {
    statusCounts?: Partial<DeliveryStatusCounts>;
    providerStatus?: SafeProviderStatus;
};

type DeliveryDetailEnvelope = ApiSuccess<DeliveryJob> & {
    providerStatus?: SafeProviderStatus;
};

type CampaignAudienceResponse = {
    campaignId: string;
    count: number;
    recipients?: {
        _id: string;
        name?: string;
        email?: string;
        interest?: string;
        status?: string;
    }[];
};

type CampaignRecipientsContractResponse = {
    campaignId: string;
    count: number;
    recipients?: {
        leadId: string;
    }[];
};

function buildListQuery(filters: DeliveryListFilters): QueryParams {
    const query: QueryParams = {};

    if (filters.campaignId?.trim()) {
        query.campaignId = filters.campaignId.trim();
    }
    if (filters.channel) {
        query.channel = filters.channel;
    }
    if (filters.deliveryStatus) {
        query.deliveryStatus = filters.deliveryStatus;
    }
    if (filters.provider) {
        query.provider = filters.provider;
    }
    if (filters.createdFrom) {
        query.createdFrom = new Date(`${filters.createdFrom}T00:00:00.000Z`).toISOString();
    }
    if (filters.createdTo) {
        query.createdTo = new Date(`${filters.createdTo}T23:59:59.999Z`).toISOString();
    }
    if (filters.page) {
        query.page = filters.page;
    }
    if (filters.limit) {
        query.limit = filters.limit;
    }

    return query;
}

function normalizePagination(
    pagination: Pagination | undefined,
    itemCount: number,
    fallbackPage = 1,
    fallbackLimit = 10
): Pagination {
    if (pagination) {
        return pagination;
    }

    return {
        page: fallbackPage,
        limit: fallbackLimit,
        total: itemCount,
        totalPages: Math.max(1, Math.ceil(itemCount / fallbackLimit))
    };
}

function normalizeStatusCounts(
    raw: Partial<DeliveryStatusCounts> | undefined,
    items: readonly DeliveryJob[]
): DeliveryStatusCounts {
    const base = createEmptyStatusCounts();

    if (raw) {
        return {
            PENDING: raw.PENDING ?? 0,
            PROCESSING: raw.PROCESSING ?? 0,
            SENT: raw.SENT ?? 0,
            FAILED: raw.FAILED ?? 0,
            CANCELLED: raw.CANCELLED ?? 0
        };
    }

    for (const item of items) {
        if (item.deliveryStatus in base) {
            base[item.deliveryStatus] += 1;
        }
    }

    return base;
}

export const deliveryApi = {
    async list(
        filters: DeliveryListFilters = {},
        signal?: AbortSignal
    ): Promise<DeliveryListResult> {
        const response = (await apiClient.get<DeliveryJob[]>("/deliveries", {
            query: buildListQuery(filters),
            signal
        })) as DeliveryHistoryEnvelope;

        const items = Array.isArray(response.data) ? response.data : [];

        return {
            items,
            pagination: normalizePagination(
                response.pagination,
                items.length,
                filters.page ?? 1,
                filters.limit ?? 10
            ),
            statusCounts: normalizeStatusCounts(response.statusCounts, items),
            providerStatus: response.providerStatus ?? null
        };
    },

    async get(
        id: string,
        signal?: AbortSignal
    ): Promise<DeliveryDetailResult> {
        const response = (await apiClient.get<DeliveryJob>(
            `/deliveries/${encodeResourceId(id)}`,
            { signal }
        )) as DeliveryDetailEnvelope;

        return {
            job: response.data,
            providerStatus: response.providerStatus ?? null
        };
    },

    async queue(input: QueueDeliveryInput): Promise<DeliveryJob> {
        const payload: Record<string, unknown> = {
            campaignId: input.campaignId,
            channel: input.channel,
            content: {
                ...(input.channel === "EMAIL"
                    ? { subject: input.content.subject?.trim() ?? "" }
                    : {}),
                body: input.content.body.trim()
            }
        };

        if (input.channel === "EMAIL" && input.leadId) {
            payload.leadId = input.leadId;
        }

        if (input.scheduledAt) {
            payload.scheduledAt = input.scheduledAt;
        }

        if (input.idempotencyKey?.trim()) {
            payload.idempotencyKey = input.idempotencyKey.trim();
        }

        const response = await apiClient.post<DeliveryJob>(
            "/deliveries",
            payload
        );

        return response.data;
    },

    async process(id: string): Promise<DeliveryJob> {
        const response = await apiClient.post<DeliveryJob>(
            `/deliveries/${encodeResourceId(id)}/process`
        );

        return response.data;
    },

    async retry(id: string): Promise<DeliveryJob> {
        const response = await apiClient.post<DeliveryJob>(
            `/deliveries/${encodeResourceId(id)}/retry`
        );

        return response.data;
    },

    async listAuthorizedCampaigns(
        signal?: AbortSignal
    ): Promise<DeliveryCampaignOption[]> {
        const response = await apiClient.get<DeliveryCampaignOption[]>(
            "/campaigns",
            { signal }
        );

        return Array.isArray(response.data) ? response.data : [];
    },

    async listEligibleRecipients(
        campaignId: string,
        role: Role,
        signal?: AbortSignal
    ): Promise<DeliveryRecipientOption[]> {
        const encodedId = encodeResourceId(campaignId);

        if (role === ROLES.ADVISOR) {
            const response = await apiClient.get<CampaignAudienceResponse>(
                `/campaigns/${encodedId}/audience`,
                { signal }
            );

            const recipients = response.data?.recipients ?? [];
            if (recipients.length > 0) {
                return recipients.map((lead) => ({
                    leadId: lead._id,
                    label: lead.name
                        ? `${lead.name}${lead.email ? ` (${lead.email})` : ""}`
                        : lead.email || `Lead ${lead._id.slice(-6)}`,
                    detail: [lead.interest, lead.status]
                        .filter(Boolean)
                        .join(" · ")
                }));
            }
        }

        // Minimal authorized recipient selection contract (M3) — never leaks private lead PII.
        const contractResponse =
            await apiClient.get<CampaignRecipientsContractResponse>(
                `/campaigns/${encodedId}/recipients`,
                { signal }
            );

        const minimalRecipients = contractResponse.data?.recipients ?? [];

        return minimalRecipients.map((entry, index) => ({
            leadId: entry.leadId,
            label: `Eligible Lead #${index + 1} (…${entry.leadId.slice(-6)})`,
            detail: "Consented campaign recipient (contact details protected)"
        }));
    },

    async getTemplate(
        templateId: string,
        signal?: AbortSignal
    ): Promise<DeliveryTemplatePreview> {
        const response = await apiClient.get<DeliveryTemplatePreview>(
            `/campaigns/templates/${encodeResourceId(templateId)}`,
            { signal }
        );

        return response.data;
    }
};