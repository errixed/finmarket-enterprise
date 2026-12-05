export function getTokenExpiration(
    token: string
): number | null {
    try {
        const parts = token.split(".");

        if (parts.length !== 3) {
            return null;
        }

        const base64 = parts[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const padded = base64.padEnd(
            Math.ceil(base64.length / 4) * 4,
            "="
        );

        const payload: unknown = JSON.parse(
            atob(padded)
        );

        if (
            typeof payload !== "object" ||
            payload === null ||
            !("exp" in payload) ||
            typeof payload.exp !== "number" ||
            !Number.isFinite(payload.exp)
        ) {
            return null;
        }

        return payload.exp * 1000;
    } catch {
        return null;
    }
}

export function isTokenExpired(
    token: string
): boolean {
    const expiration = getTokenExpiration(token);

    return expiration === null ||
        expiration <= Date.now();
}