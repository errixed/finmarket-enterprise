export default class ApiError extends Error {
    readonly status: number;
    readonly code: string;
    readonly details: unknown[];

    constructor(
        message: string,
        status: number,
        code: string,
        details: unknown[] = []
    ) {
        super(message);

        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.details = details;
    }

    get isUnauthorized(): boolean {
        return this.status === 401;
    }

    get isForbidden(): boolean {
        return this.status === 403;
    }

    get isNotFound(): boolean {
        return this.status === 404;
    }

    get isConflict(): boolean {
        return this.status === 409;
    }

    get isValidationError(): boolean {
        return this.status === 400 ||
            this.status === 422;
    }

    get isServerError(): boolean {
        return this.status >= 500;
    }

    get isNetworkError(): boolean {
        return this.status === 0;
    }
}