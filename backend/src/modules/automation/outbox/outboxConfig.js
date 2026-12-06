// Outbox settings. Every value can be overridden with an environment
// variable; invalid values fall back to the defaults.

export const OUTBOX_DEFAULTS = Object.freeze({
    maxAttempts: 8,
    baseDelayMs: 5_000,
    maxDelayMs: 5 * 60 * 1000,
    leaseMs: 60_000,
    intervalMs: 5_000,
    batchSize: 25
});

function readInt(env, name, fallback, min) {
    const value = Number(env[name]);

    return Number.isInteger(value) && value >= min ? value : fallback;
}

export function readOutboxConfig(env = process.env) {
    return {
        enabled: env.OUTBOX_WORKER_ENABLED !== "false",
        maxAttempts: readInt(env, "OUTBOX_MAX_ATTEMPTS", OUTBOX_DEFAULTS.maxAttempts, 1),
        baseDelayMs: readInt(env, "OUTBOX_RETRY_BASE_MS", OUTBOX_DEFAULTS.baseDelayMs, 100),
        maxDelayMs: readInt(env, "OUTBOX_RETRY_MAX_MS", OUTBOX_DEFAULTS.maxDelayMs, 100),
        leaseMs: readInt(env, "OUTBOX_LEASE_MS", OUTBOX_DEFAULTS.leaseMs, 1_000),
        intervalMs: readInt(env, "OUTBOX_WORKER_INTERVAL_MS", OUTBOX_DEFAULTS.intervalMs, 250),
        batchSize: readInt(env, "OUTBOX_BATCH_SIZE", OUTBOX_DEFAULTS.batchSize, 1)
    };
}

// Bounded exponential backoff: base, 2x base, 4x base ... capped at max.
// `attempts` is the number of attempts already made (1 after the first).
export function computeBackoffMs(attempts, { baseDelayMs, maxDelayMs }) {
    const exponent = Math.max(0, attempts - 1);
    const delay = baseDelayMs * 2 ** Math.min(exponent, 30);

    return Math.min(delay, maxDelayMs);
}

// Errors that will fail the same way every time (bad payload, owner or
// entity no longer valid) are terminal. Anything else (database down,
// timeouts) is treated as transient and retried.
export function isPermanentError(error) {
    const status = Number(error?.statusCode);

    if (status >= 400 && status < 500 && status !== 408 && status !== 429) {
        return true;
    }

    return error?.name === "ValidationError" || error?.name === "CastError";
}

// Short, safe message for inspection. No stack traces, no connection strings.
export function sanitizeError(error) {
    const status = Number(error?.statusCode);

    const code =
        typeof error?.code === "string" &&
            /^[A-Z][A-Z0-9_]{0,99}$/.test(error.code)
            ? error.code
            : null;

    if (isPermanentError(error)) {
        return {
            message: "Event dispatch was rejected.",
            code: code ?? "DISPATCH_REJECTED"
        };
    }

    if (status === 429) {
        return {
            message: "Event dispatch was rate limited.",
            code: code ?? "RATE_LIMITED"
        };
    }

    if (status === 408) {
        return {
            message: "Event dispatch timed out.",
            code: code ?? "DISPATCH_TIMEOUT"
        };
    }

    return {
        message:
            "Event dispatch failed due to a temporary or unknown error.",
        code: code ?? "DISPATCH_FAILED"
    };
}