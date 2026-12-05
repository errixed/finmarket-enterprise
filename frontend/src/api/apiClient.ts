"use client";

import { API_CONFIG } from "./apiConfig";

import ApiError from "./ApiError";

import {
    normalizeApiError
} from "./errorUtils";

import {
    tokenStore
} from "@/auth/tokenStore";

import {
    authEvents
} from "@/auth/authEvents";

import type {
    ApiRequestOptions,
    ApiSuccess,
    QueryParams
} from "@/types/api";

function buildUrl(
    endpoint: string,
    query?: QueryParams
): string {
    if (
        !endpoint.startsWith("/") ||
        endpoint.startsWith("//") ||
        endpoint.includes("\\") ||
        endpoint.includes("?") ||
        endpoint.includes("#")
    ) {
        throw new ApiError(
            "Invalid API endpoint.",
            0,
            "INVALID_ENDPOINT"
        );
    }

    const segments = endpoint.split("/");

    const invalidSegment = segments.some(segment => {
        try {
            const decoded = decodeURIComponent(segment);

            return decoded === "." ||
                decoded === ".." ||
                decoded.includes("/") ||
                decoded.includes("\\");
        } catch {
            return true;
        }
    });

    if (invalidSegment) {
        throw new ApiError(
            "Invalid API endpoint.",
            0,
            "INVALID_ENDPOINT"
        );
    }

    const params = new URLSearchParams();

    if (query) {
        Object.entries(query).forEach(
            ([key, value]) => {
                if (Array.isArray(value)) {
                    value.forEach(item => {
                        if (
                            item !== undefined &&
                            item !== null
                        ) {
                            params.append(
                                key,
                                String(item)
                            );
                        }
                    });

                    return;
                }

                if (
                    value !== undefined &&
                    value !== null
                ) {
                    params.append(
                        key,
                        String(value)
                    );
                }
            }
        );
    }

    const queryString = params.toString();

    return `${API_CONFIG.BASE_URL}${endpoint}${queryString ? `?${queryString}` : ""
        }`;
}

async function readResponse(
    response: Response
): Promise<unknown> {
    const contentType =
        response.headers.get("content-type") ?? "";

    if (!contentType.toLowerCase().includes("json")) {
        return null;
    }

    try {
        return await response.json();
    } catch (error) {
        if (
            error instanceof Error &&
            error.name === "AbortError"
        ) {
            throw error;
        }

        return null;
    }
}

function isSuccessEnvelope<T>(
    payload: unknown
): payload is ApiSuccess<T> {
    return typeof payload === "object" &&
        payload !== null &&
        "success" in payload &&
        payload.success === true &&
        "data" in payload;
}

async function request<T>(
    endpoint: string,
    options: ApiRequestOptions = {}
): Promise<ApiSuccess<T>> {
    const {
        method = "GET",
        query,
        body,
        authenticated = true,
        handleUnauthorized = true,
        signal,
        headers: customHeaders
    } = options;

    const url = buildUrl(endpoint, query);

    const headers = new Headers(
        API_CONFIG.DEFAULT_HEADERS
    );

    if (customHeaders) {
        new Headers(customHeaders).forEach(
            (value, key) => {
                headers.set(key, value);
            }
        );
    }

    headers.delete("Authorization");

    const requestToken = authenticated
        ? tokenStore.get()
        : null;

    if (authenticated) {
        if (!requestToken) {
            throw new ApiError(
                "Authentication is required.",
                401,
                "UNAUTHORIZED"
            );
        }

        headers.set(
            "Authorization",
            `Bearer ${requestToken}`
        );
    }

    let requestBody: string | undefined;

    if (body !== undefined) {
        if (method === "GET") {
            throw new ApiError(
                "GET requests cannot contain a request body.",
                0,
                "INVALID_REQUEST_BODY"
            );
        }

        headers.set(
            "Content-Type",
            "application/json"
        );

        requestBody = JSON.stringify(body);
    }

    let response: Response;

    try {
        response = await fetch(url, {
            method,
            headers,
            body: requestBody,
            signal,
            cache: "no-store",
            credentials: "omit",
            redirect: "error"
        });
    } catch (error) {
        if (
            error instanceof Error &&
            error.name === "AbortError"
        ) {
            throw error;
        }

        throw new ApiError(
            "Unable to connect to FinMarket Enterprise.",
            0,
            "NETWORK_ERROR"
        );
    }

    const payload = await readResponse(response);
    if (!response.ok) {
        const apiError = normalizeApiError(
            response.status,
            payload
        );

        if (
            response.status === 401 &&
            authenticated &&
            handleUnauthorized &&
            apiError.code !== "INVALID_CREDENTIALS" &&
            requestToken &&
            requestToken === tokenStore.get()
        ) {
            tokenStore.clear();
            authEvents.unauthorized();
        }

        throw apiError;
    }

    if (!isSuccessEnvelope<T>(payload)) {
        throw new ApiError(
            "An invalid response was received from the server.",
            502,
            "INVALID_RESPONSE"
        );
    }

    return payload;
}

export const apiClient = {
    request,

    get<T>(
        endpoint: string,
        options: Omit<
            ApiRequestOptions,
            "method" | "body"
        > = {}
    ): Promise<ApiSuccess<T>> {
        return request<T>(endpoint, {
            ...options,
            method: "GET"
        });
    },

    post<T>(
        endpoint: string,
        body?: unknown,
        options: Omit<
            ApiRequestOptions,
            "method" | "body"
        > = {}
    ): Promise<ApiSuccess<T>> {
        return request<T>(endpoint, {
            ...options,
            method: "POST",
            body
        });
    },

    put<T>(
        endpoint: string,
        body?: unknown,
        options: Omit<
            ApiRequestOptions,
            "method" | "body"
        > = {}
    ): Promise<ApiSuccess<T>> {
        return request<T>(endpoint, {
            ...options,
            method: "PUT",
            body
        });
    },

    patch<T>(
        endpoint: string,
        body?: unknown,
        options: Omit<
            ApiRequestOptions,
            "method" | "body"
        > = {}
    ): Promise<ApiSuccess<T>> {
        return request<T>(endpoint, {
            ...options,
            method: "PATCH",
            body
        });
    },

    delete<T>(
        endpoint: string,
        options: Omit<
            ApiRequestOptions,
            "method"
        > = {}
    ): Promise<ApiSuccess<T>> {
        return request<T>(endpoint, {
            ...options,
            method: "DELETE"
        });
    }
};