import ApiError from "./ApiError";

function isRecord(
    value: unknown
): value is Record<string, unknown> {
    return typeof value === "object" &&
        value !== null &&
        !Array.isArray(value);
}

function defaultMessage(status: number): string {
    switch (status) {
        case 400:
            return "Please check the information provided.";

        case 401:
            return "Authentication is required.";

        case 403:
            return "You do not have permission to perform this action.";

        case 404:
            return "The requested resource was not found.";

        case 409:
            return "The request conflicts with the current resource state.";

        case 413:
            return "The request is too large.";

        case 422:
            return "The provided information is invalid.";

        case 429:
            return "Too many requests. Please try again later.";

        case 503:
            return "The service is temporarily unavailable.";

        default:
            return status >= 500
                ? "An unexpected server error occurred."
                : "The request could not be completed.";
    }
}

export function normalizeApiError(
    status: number,
    payload: unknown
): ApiError {
    const error =
        isRecord(payload) && isRecord(payload.error)
            ? payload.error
            : null;

    const code =
        typeof error?.code === "string"
            ? error.code
            : `HTTP_${status}`;

    const message =
        status >= 500
            ? defaultMessage(status)
            : typeof error?.message === "string" &&
                error.message.trim()
                ? error.message
                : defaultMessage(status);

    const details =
        status < 500 &&
        Array.isArray(error?.details)
            ? error.details
            : [];

    return new ApiError(
        message,
        status,
        code,
        details
    );
}

export function getErrorMessage(
    error: unknown
): string {
    if (error instanceof ApiError) {
        return error.message;
    }

    return "An unexpected error occurred. Please try again.";
}

export function isRequestCancelled(
    error: unknown
): boolean {
    return error instanceof Error &&
        error.name === "AbortError";
}