import {
    describe,
    it,
    expect,
    beforeEach,
    vi
} from "vitest";

import {
    act,
    renderHook
} from "@testing-library/react";

import type {
    ReactNode
} from "react";

import {
    AuthProvider,
    useAuth
} from "@/auth/AuthContext";

import {
    tokenStore
} from "@/auth/tokenStore";

import {
    authEvents
} from "@/auth/authEvents";

import {
    identityApi
} from "@/features/identity/api/identityApi";

import {
    PERMISSIONS
} from "@/config/permissions";

import ApiError from "@/api/ApiError";

import {
    ROLES,
    type User
} from "@/types/auth";

vi.mock(
    "@/features/identity/api/identityApi",
    () => ({
        identityApi: {
            login: vi.fn(),
            getCurrentUser: vi.fn()
        }
    })
);

const user: User = {
    id: "507f1f77bcf86cd799439011",
    name: "Development Advisor",
    email: "advisor@example.com",
    role: ROLES.ADVISOR,
    isActive: true,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z"
};

const advisorId = "507f1f77bcf86cd799439012";

const credentials = {
    email: "advisor@example.com",
    password: "SyntheticTestPassword123!"
};

function createTestToken(): string {
    const payload = btoa(
        JSON.stringify({
            exp:
                Math.floor(Date.now() / 1000) +
                3600
        })
    );

    return `header.${payload}.signature`;
}

function Wrapper({
    children
}: {
    children: ReactNode
}) {
    return (
        <AuthProvider>
            {children}
        </AuthProvider>
    );
}

beforeEach(() => {
    tokenStore.clear();

    vi.resetAllMocks();
});

function mockSuccessfulLogin() {
    const token = createTestToken();

    vi.mocked(identityApi.login)
        .mockResolvedValue({
            success: true,
            data: {
                token,
                tokenType: "Bearer",
                expiresIn: "1h",
                user
            }
        });

    vi.mocked(identityApi.getCurrentUser)
        .mockResolvedValue({
            success: true,
            data: {
                user,
                advisorId
            }
        });

    return token;
}

describe("AuthProvider", () => {
    it("starts unauthenticated", () => {
        const { result } = renderHook(
            () => useAuth(),
            { wrapper: Wrapper }
        );

        expect(
            result.current.status
        ).toBe("unauthenticated");

        expect(
            result.current.user
        ).toBeNull();
    });

    it("authenticates using the current-user endpoint", async () => {
        const token = mockSuccessfulLogin();

        const { result } = renderHook(
            () => useAuth(),
            { wrapper: Wrapper }
        );

        await act(async () => {
            await result.current.login(
                credentials
            );
        });

        expect(
            result.current.isAuthenticated
        ).toBe(true);

        expect(
            result.current.user
        ).toEqual(user);

        expect(
            result.current.advisorId
        ).toBe(advisorId);

        expect(
            tokenStore.get()
        ).toBe(token);

        expect(
            identityApi.getCurrentUser
        ).toHaveBeenCalledOnce();
    });

    it("exposes the authenticated role and permissions", async () => {
        mockSuccessfulLogin();

        const { result } = renderHook(
            () => useAuth(),
            { wrapper: Wrapper }
        );

        await act(async () => {
            await result.current.login(
                credentials
            );
        });

        expect(
            result.current.hasRole(ROLES.ADVISOR)
        ).toBe(true);

        expect(
            result.current.hasRole(ROLES.ADMIN)
        ).toBe(false);

        expect(
            result.current.hasPermission(
                PERMISSIONS.MANAGE_OWN_LEADS
            )
        ).toBe(true);

        expect(
            result.current.hasPermission(
                PERMISSIONS.MANAGE_USERS
            )
        ).toBe(false);
    });

    it("clears authentication during logout", async () => {
        mockSuccessfulLogin();

        const { result } = renderHook(
            () => useAuth(),
            { wrapper: Wrapper }
        );

        await act(async () => {
            await result.current.login(
                credentials
            );
        });

        act(() => {
            result.current.logout();
        });

        expect(
            result.current.status
        ).toBe("unauthenticated");

        expect(
            result.current.user
        ).toBeNull();

        expect(
            result.current.advisorId
        ).toBeNull();

        expect(
            result.current.permissions
        ).toEqual([]);

        expect(
            tokenStore.get()
        ).toBeNull();
    });

    it("clears authentication when an unauthorized event occurs", async () => {
        mockSuccessfulLogin();

        const { result } = renderHook(
            () => useAuth(),
            { wrapper: Wrapper }
        );

        await act(async () => {
            await result.current.login(
                credentials
            );
        });

        act(() => {
            authEvents.unauthorized();
        });

        expect(
            result.current.isAuthenticated
        ).toBe(false);

        expect(
            tokenStore.get()
        ).toBeNull();
    });

    it("handles invalid login credentials", async () => {
        vi.mocked(identityApi.login)
            .mockRejectedValue(
                new ApiError(
                    "Invalid email or password.",
                    401,
                    "INVALID_CREDENTIALS"
                )
            );

        const { result } = renderHook(
            () => useAuth(),
            { wrapper: Wrapper }
        );

        await act(async () => {
            await expect(
                result.current.login(credentials)
            ).rejects.toThrow(
                "Invalid email or password."
            );
        });

        expect(
            result.current.status
        ).toBe("unauthenticated");

        expect(
            tokenStore.get()
        ).toBeNull();
    });

    it("rejects an inactive current user", async () => {
        mockSuccessfulLogin();

        vi.mocked(identityApi.getCurrentUser)
            .mockResolvedValue({
                success: true,
                data: {
                    user: {
                        ...user,
                        isActive: false
                    },
                    advisorId
                }
            });

        const { result } = renderHook(
            () => useAuth(),
            { wrapper: Wrapper }
        );

        await act(async () => {
            await expect(
                result.current.login(credentials)
            ).rejects.toThrow(
                "This account is inactive."
            );
        });

        expect(
            result.current.isAuthenticated
        ).toBe(false);

        expect(
            tokenStore.get()
        ).toBeNull();
    });

    it("clears the token when current-user retrieval fails", async () => {
        mockSuccessfulLogin();

        vi.mocked(identityApi.getCurrentUser)
            .mockRejectedValue(
                new ApiError(
                    "Authentication is required.",
                    401,
                    "INVALID_TOKEN"
                )
            );

        const { result } = renderHook(
            () => useAuth(),
            { wrapper: Wrapper }
        );

        await act(async () => {
            await expect(
                result.current.login(credentials)
            ).rejects.toThrow();
        });

        expect(
            result.current.status
        ).toBe("unauthenticated");

        expect(
            tokenStore.get()
        ).toBeNull();
    });
});