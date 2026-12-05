import {
    describe,
    it,
    expect
} from "vitest";

import {
    getTokenExpiration,
    isTokenExpired
} from "@/auth/tokenUtils";

function createTestToken(
    expiration: number
): string {
    const header = btoa(
        JSON.stringify({
            alg: "HS256",
            typ: "JWT"
        })
    );

    const payload = btoa(
        JSON.stringify({
            exp: expiration
        })
    );

    return `${header}.${payload}.test-signature`;
}

describe("JWT expiration utilities", () => {
    it("returns expiration in milliseconds", () => {
        const expiration =
            Math.floor(Date.now() / 1000) + 3600;

        expect(
            getTokenExpiration(
                createTestToken(expiration)
            )
        ).toBe(expiration * 1000);
    });

    it("accepts an unexpired token", () => {
        const expiration =
            Math.floor(Date.now() / 1000) + 3600;

        expect(
            isTokenExpired(
                createTestToken(expiration)
            )
        ).toBe(false);
    });

    it("detects an expired token", () => {
        const expiration =
            Math.floor(Date.now() / 1000) - 3600;

        expect(
            isTokenExpired(
                createTestToken(expiration)
            )
        ).toBe(true);
    });

    it("rejects malformed tokens", () => {
        expect(
            isTokenExpired("invalid-token")
        ).toBe(true);
    });

    it("rejects tokens without expiration", () => {
        const payload = btoa(
            JSON.stringify({
                sub: "test-user"
            })
        );

        expect(
            isTokenExpired(
                `header.${payload}.signature`
            )
        ).toBe(true);
    });
});