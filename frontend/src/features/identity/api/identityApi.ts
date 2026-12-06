import {
    apiClient
} from "@/api/apiClient";

import type {
    LoginCredentials,
    LoginData,
    RegistrationCredentials,
    RegistrationData,
    CurrentUserData,
    AccountUpdateInput,
    PasswordChangeInput,
    PasswordChangeData,
    AdvisorProfile,
    AdvisorProfileInput
} from "@/types/auth";

export const identityApi = {
    getOwnAdvisorProfile(signal?: AbortSignal) {
        return apiClient.get<AdvisorProfile>(
            "/advisors/me",
            { signal }
        );
    },
    login(
        credentials: LoginCredentials,
        signal?: AbortSignal
    ) {
        return apiClient.post<LoginData>(
            "/auth/login",
            credentials,
            {
                authenticated: false,
                handleUnauthorized: false,
                signal
            }
        );
    },

    register(
        credentials: RegistrationCredentials,
        signal?: AbortSignal
    ) {
        return apiClient.post<RegistrationData>(
            "/auth/register",
            credentials,
            {
                authenticated: false,
                handleUnauthorized: false,
                signal
            }
        );
    },

    getCurrentUser(
        signal?: AbortSignal
    ) {
        return apiClient.get<CurrentUserData>(
            "/auth/me",
            { signal }
        );
    },

    updateAccount(
        input: AccountUpdateInput,
        signal?: AbortSignal
    ) {
        return apiClient.patch<CurrentUserData>(
            "/auth/me",
            input,
            { signal }
        );
    },

    changePassword(
        input: PasswordChangeInput,
        signal?: AbortSignal
    ) {
        return apiClient.patch<PasswordChangeData>(
            "/auth/me/password",
            input,
            { signal }
        );
    },

    listAdvisors(
        signal?: AbortSignal
    ) {
        return apiClient.get<AdvisorProfile[]>(
            "/advisors",
            {
                authenticated: false,
                signal
            }
        );
    },

    getAdvisor(
        advisorId: string,
        signal?: AbortSignal
    ) {
        return apiClient.get<AdvisorProfile>(
            `/advisors/${encodeURIComponent(advisorId)}`,
            {
                authenticated: false,
                signal
            }
        );
    },

    updateAdvisorProfile(
        advisorId: string,
        input: AdvisorProfileInput,
        signal?: AbortSignal
    ) {
        return apiClient.patch<AdvisorProfile>(
            `/advisors/${encodeURIComponent(advisorId)}`,
            input,
            { signal }
        );
    }
};