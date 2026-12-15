import { apiClient } from "@/api/apiClient";

import type { QueryParams } from "@/types/api";

import type {
    AnalyticsSummary,
    AutomationExecution,
    AutomationRule,
    ActivityEvent,
    RuleInput,
    SimulationInput,
    SimulationResult
} from "./automationTypes";

// All requests go through the shared client: /api/v1 base URL, Bearer JWT,
// and 401 handling. Nothing here talks to the database or Next.js routes.

const encodeId = (id: string) => encodeURIComponent(id);

export const automationApi = {
    listRules(query: QueryParams = {}, signal?: AbortSignal) {
        return apiClient.get<AutomationRule[]>("/automations", { query, signal });
    },

    getRule(id: string, signal?: AbortSignal) {
        return apiClient.get<AutomationRule>(`/automations/${encodeId(id)}`, { signal });
    },

    createRule(input: RuleInput) {
        return apiClient.post<AutomationRule>("/automations", input);
    },

    updateRule(id: string, changes: Partial<RuleInput>) {
        return apiClient.patch<AutomationRule>(`/automations/${encodeId(id)}`, changes);
    },

    listEvents(query: QueryParams = {}, signal?: AbortSignal) {
        return apiClient.get<ActivityEvent[]>("/automations/events", { query, signal });
    },

    listExecutions(query: QueryParams = {}, signal?: AbortSignal) {
        return apiClient.get<AutomationExecution[]>("/automations/executions", { query, signal });
    },

    simulateEvent(input: SimulationInput) {
        return apiClient.post<SimulationResult>("/automations/simulate-event", input);
    },

    getAnalyticsSummary(signal?: AbortSignal) {
        return apiClient.get<AnalyticsSummary>("/analytics/summary", { signal });
    }
};
