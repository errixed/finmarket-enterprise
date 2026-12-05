export type HttpMethod =
    | "GET"
    | "POST"
    | "PUT"
    | "PATCH"
    | "DELETE";

export type QueryValue =
    | string
    | number
    | boolean
    | null
    | undefined;

export type QueryParams = Record<
    string,
    QueryValue | readonly QueryValue[]
>;

export type Pagination = {
    page: number;
    limit: number;
    total: number;
    totalPages?: number;
    pages?: number;
};

export type ApiSuccess<T> = {
    success: true;
    data: T;
    count?: number;
    pagination?: Pagination;
};

export type ApiErrorDetail = {
    field?: string;
    message?: string;
    code?: string;
};

export type ApiFailure = {
    success: false;
    error: {
        code: string;
        message: string;
        details?: unknown[];
    };
};

export type ApiResponse<T> =
    | ApiSuccess<T>
    | ApiFailure;

export type ApiRequestOptions = {
    method?: HttpMethod;
    query?: QueryParams;
    body?: unknown;
    authenticated?: boolean;
    handleUnauthorized?: boolean;
    signal?: AbortSignal;
    headers?: HeadersInit;
};

export type HealthData = {
    status: "OK" | "UNAVAILABLE";
    application: string;
    database: "CONNECTED" | "DISCONNECTED";
    timestamp: string;
};