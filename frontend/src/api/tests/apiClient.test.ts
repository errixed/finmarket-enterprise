import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach
} from "vitest";

import { apiClient } from "@/api/apiClient";
import { tokenStore } from "@/auth/tokenStore";
import { authEvents } from "@/auth/authEvents";

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(
    payload: unknown,
    status = 200
): Response {
    return new Response(
        JSON.stringify(payload),
        {
            status,
            headers: {
                "Content-Type": "application/json"
            }
        }
    );
}

function mockSuccess() {
    fetchMock.mockResolvedValue(
        jsonResponse({
            success: true,
            data: []
        })
    );
}

beforeEach(() => {
    fetchMock.mockReset();

    vi.stubGlobal("fetch", fetchMock);

    tokenStore.clear();
});

afterEach(() => {
    tokenStore.clear();

    vi.unstubAllGlobals();
});

describe("Centralized API client", () => {
    it("uses the versioned API base path", async () => {
        mockSuccess();

        await apiClient.get("/advisors", {
            authenticated: false
        });

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/v1/advisors",
            expect.objectContaining({
                method: "GET"
            })
        );
    });

    it("preserves the full response envelope", async () => {
        const envelope = {
            success: true,
            data: [{ id: "1" }],
            count: 1,
            pagination: {
                page: 1,
                limit: 10,
                total: 1
            }
        };

        fetchMock.mockResolvedValue(
            jsonResponse(envelope)
        );

        const result = await apiClient.get(
            "/advisors",
            { authenticated: false }
        );

        expect(result).toEqual(envelope);
    });

    it("serializes query parameters", async () => {
        mockSuccess();

        tokenStore.set("test-token");

        await apiClient.get("/leads", {
            query: {
                page: 2,
                limit: 10,
                search: "Financial Planning",
                active: true,
                status: ["NEW", "CONTACTED"],
                ignored: null
            }
        });

        const [url] = fetchMock.mock.calls[0];

        expect(url).toBe(
            "/api/v1/leads?page=2&limit=10&search=Financial+Planning&active=true&status=NEW&status=CONTACTED"
        );
    });

    it("attaches the current authentication token", async () => {
        mockSuccess();

        tokenStore.set("current-token");

        await apiClient.get("/auth/me");

        const options = fetchMock.mock.calls[0][1];

        expect(
            new Headers(options?.headers)
                .get("Authorization")
        ).toBe("Bearer current-token");
    });

    it("does not attach tokens to public requests", async () => {
        mockSuccess();

        tokenStore.set("private-token");

        await apiClient.get("/advisors", {
            authenticated: false
        });

        const options = fetchMock.mock.calls[0][1];

        expect(
            new Headers(options?.headers)
                .has("Authorization")
        ).toBe(false);
    });

    it("prevents custom authorization header overrides", async () => {
        mockSuccess();

        tokenStore.set("current-token");

        await apiClient.get("/auth/me", {
            headers: {
                Authorization: "Bearer other-token"
            }
        });

        const options = fetchMock.mock.calls[0][1];

        expect(
            new Headers(options?.headers)
                .get("Authorization")
        ).toBe("Bearer current-token");
    });

    it("rejects protected requests without a token", async () => {
        await expect(
            apiClient.get("/auth/me")
        ).rejects.toMatchObject({
            status: 401,
            code: "UNAUTHORIZED"
        });

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("serializes JSON request bodies", async () => {
        mockSuccess();

        tokenStore.set("test-token");

        const body = {
            name: "Test User"
        };

        await apiClient.patch("/auth/me", body);

        const options = fetchMock.mock.calls[0][1];

        expect(options?.method).toBe("PATCH");

        expect(options?.body).toBe(
            JSON.stringify(body)
        );

        expect(
            new Headers(options?.headers)
                .get("Content-Type")
        ).toBe("application/json");
    });

    it("rejects GET requests containing a body", async () => {
        await expect(
            apiClient.request("/advisors", {
                authenticated: false,
                method: "GET",
                body: { name: "Test" }
            })
        ).rejects.toMatchObject({
            code: "INVALID_REQUEST_BODY"
        });

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejects invalid and unsafe endpoints", async () => {
        const endpoints = [
            "https://example.com",
            "//example.com",
            "/../admin",
            "/leads/%2e%2e/admin",
            "/leads/%2Fadmin",
            "/leads?page=1",
            "/leads#section"
        ];

        for (const endpoint of endpoints) {
            await expect(
                apiClient.get(endpoint, {
                    authenticated: false
                })
            ).rejects.toMatchObject({
                code: "INVALID_ENDPOINT"
            });
        }

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("clears authentication after an invalid token response", async () => {
        tokenStore.set("expired-token");

        const listener = vi.fn();

        const unsubscribe =
            authEvents.subscribe(listener);

        fetchMock.mockResolvedValue(
            jsonResponse({
                success: false,
                error: {
                    code: "INVALID_TOKEN",
                    message: "Invalid token."
                }
            }, 401)
        );

        try {
            await expect(
                apiClient.get("/auth/me")
            ).rejects.toMatchObject({
                status: 401,
                code: "INVALID_TOKEN"
            });

            expect(tokenStore.get()).toBeNull();

            expect(listener).toHaveBeenCalledOnce();
        } finally {
            unsubscribe();
        }
    });

    it("preserves authentication after an incorrect password", async () => {
        tokenStore.set("current-token");

        fetchMock.mockResolvedValue(
            jsonResponse({
                success: false,
                error: {
                    code: "INVALID_CREDENTIALS",
                    message: "Incorrect current password."
                }
            }, 401)
        );

        await expect(
            apiClient.patch("/auth/me/password", {
                currentPassword: "incorrect",
                newPassword: "TestPassword123!"
            })
        ).rejects.toMatchObject({
            code: "INVALID_CREDENTIALS"
        });

        expect(tokenStore.get()).toBe("current-token");
    });

    it("preserves authentication after a forbidden response", async () => {
        tokenStore.set("current-token");

        fetchMock.mockResolvedValue(
            jsonResponse({
                success: false,
                error: {
                    code: "FORBIDDEN",
                    message: "Access denied."
                }
            }, 403)
        );

        await expect(
            apiClient.get("/admin/users")
        ).rejects.toMatchObject({
            status: 403,
            code: "FORBIDDEN"
        });

        expect(tokenStore.get()).toBe("current-token");
    });

    it("does not clear a newer token after a stale request fails", async () => {
        tokenStore.set("old-token");

        let finish!: (response: Response) => void;

        fetchMock.mockImplementation(
            () => new Promise<Response>(resolve => {
                finish = resolve;
            })
        );

        const request = apiClient.get("/auth/me");

        tokenStore.set("new-token");

        finish(
            jsonResponse({
                success: false,
                error: {
                    code: "INVALID_TOKEN",
                    message: "Invalid token."
                }
            }, 401)
        );

        await expect(request).rejects.toMatchObject({
            status: 401
        });

        expect(tokenStore.get()).toBe("new-token");
    });

    it("does not clear authentication after a failed public login", async () => {
        tokenStore.set("existing-token");

        fetchMock.mockResolvedValue(
            jsonResponse({
                success: false,
                error: {
                    code: "INVALID_CREDENTIALS",
                    message: "Invalid credentials."
                }
            }, 401)
        );

        await expect(
            apiClient.post(
                "/auth/login",
                {
                    email: "user@example.com",
                    password: "incorrect"
                },
                {
                    authenticated: false,
                    handleUnauthorized: false
                }
            )
        ).rejects.toMatchObject({
            status: 401
        });

        expect(
            tokenStore.get()
        ).toBe("existing-token");
    });

    it("preserves validation error details", async () => {
        const details = [
            {
                field: "email",
                message: "Invalid email."
            }
        ];

        fetchMock.mockResolvedValue(
            jsonResponse({
                success: false,
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Validation failed.",
                    details
                }
            }, 400)
        );

        await expect(
            apiClient.post(
                "/auth/register",
                {},
                { authenticated: false }
            )
        ).rejects.toMatchObject({
            status: 400,
            code: "VALIDATION_ERROR",
            details
        });
    });

    it("normalizes network failures", async () => {
        fetchMock.mockRejectedValue(
            new TypeError("Network failure")
        );

        await expect(
            apiClient.get("/advisors", {
                authenticated: false
            })
        ).rejects.toMatchObject({
            status: 0,
            code: "NETWORK_ERROR"
        });
    });

    it("rejects invalid successful response envelopes", async () => {
        fetchMock.mockResolvedValue(
            jsonResponse({
                unexpected: true
            })
        );

        await expect(
            apiClient.get("/advisors", {
                authenticated: false
            })
        ).rejects.toMatchObject({
            status: 502,
            code: "INVALID_RESPONSE"
        });
    });

    it("preserves request cancellation", async () => {
        const controller =
            new AbortController();

        const error = new Error(
            "Request aborted."
        );

        error.name = "AbortError";

        fetchMock.mockRejectedValue(error);

        controller.abort();

        await expect(
            apiClient.get("/advisors", {
                authenticated: false,
                signal: controller.signal
            })
        ).rejects.toBe(error);

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/v1/advisors",
            expect.objectContaining({
                signal: controller.signal
            })
        );
    });

    it("does not expose internal server error messages", async () => {
        fetchMock.mockResolvedValue(
            jsonResponse({
                success: false,
                error: {
                    code: "INTERNAL_ERROR",
                    message: "Sensitive internal database error."
                }
            }, 500)
        );

        await expect(
            apiClient.get("/advisors", {
                authenticated: false
            })
        ).rejects.not.toThrow(
            "Sensitive internal database error."
        );
    });
});