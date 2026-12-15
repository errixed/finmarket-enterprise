import { apiClient } from "@/api/apiClient";
import type { Pagination } from "@/types/api";

export const statuses = ["NEW", "CONTACTED", "CONSULTATION_REQUESTED", "CONVERTED"] as const;
export const sources = ["WEBSITE", "FACEBOOK", "MANUAL", "OTHER"] as const;
export type LeadStatus = typeof statuses[number];
export type LeadSource = typeof sources[number];

export type Lead = {
    _id: string;
    advisorId: string;
    name: string;
    email: string;
    phone: string;
    interest: string;
    status: LeadStatus;
    source: LeadSource;
    notes: string;
    marketingConsent: boolean;
    consentRecordedAt: string | null;
    unsubscribedAt: string | null;
    archivedAt?: string | null;
    createdAt: string;
    updatedAt: string;
};

export type LeadFormValues = Pick<Lead, "name" | "email" | "phone" | "interest" | "source" | "notes" | "marketingConsent">;
export type LeadPatch = Partial<LeadFormValues & Pick<Lead, "status">>;
export type LeadFilters = { search?: string; interest?: string; status?: string; source?: string; marketingConsent?: string; archived?: boolean; page?: number; limit?: number };
export type LeadList = { records: Lead[]; pagination: Pagination };

export const nextStatus = (status: LeadStatus): LeadStatus | undefined => statuses[statuses.indexOf(status) + 1];
export const statusLabel = (value: string) => value.toLowerCase().replaceAll("_", " ").replace(/^./, char => char.toUpperCase());
export const displayDate = (value?: string | null) => value ? new Intl.DateTimeFormat("en-CA", {dateStyle: "medium", timeStyle: "short"}).format(new Date(value)) : "—";

function leadPath(id: string) {
    if (!/^[a-f0-9]{24}$/i.test(id)) throw new Error("Invalid lead id.");
    return `/leads/${id}`;
}

export const leadApi = {
    async list(filters: LeadFilters, signal?: AbortSignal): Promise<LeadList> {
        const response = await apiClient.get<Lead[]>("/leads", {query: {...filters}, signal});
        if (!response.pagination) throw new Error("Lead pagination was missing.");
        return {records: response.data, pagination: response.pagination};
    },
    async get(id: string, signal?: AbortSignal) {
        return (await apiClient.get<Lead>(leadPath(id), {signal})).data;
    },
    async create(values: LeadFormValues) {
        return (await apiClient.post<Lead>("/leads", values)).data;
    },
    async update(id: string, values: LeadPatch) {
        return (await apiClient.patch<Lead>(leadPath(id), values)).data;
    },
    async archive(id: string) {
        return (await apiClient.delete<Lead>(leadPath(id))).data;
    }
};
