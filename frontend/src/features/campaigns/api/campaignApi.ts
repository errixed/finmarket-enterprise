import { encodeResourceId } from "@/utils/identifiers";
import { apiClient } from "@/api/apiClient";
export const strategies = ["NEWSLETTER", "RETIREMENT_PLANNING", "INVESTMENT_EDUCATION", "WEBINAR", "CONSULTATION_OFFER", "OTHER"] as const;
export const channels = ["EMAIL", "FACEBOOK"] as const;
export const statuses = ["DRAFT", "SCHEDULED", "ACTIVE", "COMPLETED", "CANCELLED"] as const;
export const leadStatuses = ["NEW", "CONTACTED", "CONSULTATION_REQUESTED", "CONVERTED"] as const;
export type CampaignStatus = typeof statuses[number];
export type Campaign = { _id: string; title: string; description: string; strategy: string; channel: string; status: CampaignStatus; scheduledAt: string | null; templateId: string | null; audience: { interests: string[]; leadStatuses: string[] }; activationFailure?: string | null; updatedAt: string };
export type Template = { _id: string; name: string; channel: string; subject: string; body: string; isActive: boolean };
export type Audience = { campaignId: string; count: number; recipients?: { _id: string; name: string; email: string; interest: string; status: string }[] };
export type Specialist = { userId: string; name: string | null };
export type CampaignInput = Pick<Campaign, "title" | "description" | "strategy" | "channel" | "audience" | "templateId" | "scheduledAt" | "status">;
export const path = (id: string) => `/campaigns/${encodeResourceId(id)}`;
export const campaignApi = {
 list: (signal?: AbortSignal) => apiClient.get<Campaign[]>("/campaigns", { signal }),
 get: (id: string, signal?: AbortSignal) => apiClient.get<Campaign>(path(id), { signal }),
 create: (data: CampaignInput) => apiClient.post<Campaign>("/campaigns", data),
 update: (id: string, data: Partial<CampaignInput>) => apiClient.patch<Campaign>(path(id), data),
 audience: (id: string, signal?: AbortSignal) => apiClient.get<Audience>(`${path(id)}/audience`, { signal }),
 specialists: (id: string, signal?: AbortSignal) => apiClient.get<Specialist[]>(`${path(id)}/specialists`, { signal }),
 assign: (id: string, specialistUserId: string) => apiClient.post(`${path(id)}/specialists`, { specialistUserId }),
 remove: (id: string, userId: string) => apiClient.delete(`${path(id)}/specialists/${encodeResourceId(userId)}`),
 templates: (signal?: AbortSignal) => apiClient.get<Template[]>("/campaigns/templates", { signal }),
 template: (id: string, signal?: AbortSignal) => apiClient.get<Template>(`/campaigns/templates/${encodeResourceId(id)}`, { signal }),
 createTemplate: (data: Omit<Template,"_id">) => apiClient.post<Template>("/campaigns/templates", data),
};
export const transitions: Record<CampaignStatus, CampaignStatus[]> = { DRAFT: ["SCHEDULED","ACTIVE","CANCELLED"], SCHEDULED: ["DRAFT","ACTIVE","CANCELLED"], ACTIVE: ["COMPLETED","CANCELLED"], COMPLETED: [], CANCELLED: [] };
