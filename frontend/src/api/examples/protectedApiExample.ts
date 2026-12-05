import {
    apiClient
} from "@/api/apiClient";

export type LeadSummary = {
    _id: string;
    name: string;
    email: string;
    advisorId: string;
    status: string;
    marketingConsent: boolean;
};

export function getLeadPageExample(
    page = 1,
    limit = 10,
    signal?: AbortSignal
) {
    return apiClient.get<LeadSummary[]>(
        "/leads",
        {
            query: {
                page,
                limit
            },
            signal
        }
    );
}