import {
    apiClient
} from "./apiClient";

import type {
    HealthData
} from "@/types/api";

export const healthApi = {
    getHealth(signal?: AbortSignal) {
        return apiClient.get<HealthData>(
            "/health",
            {
                authenticated: false,
                signal
            }
        );
    }
};