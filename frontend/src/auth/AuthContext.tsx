"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode
} from "react";

import {
    tokenStore
} from "./tokenStore";

import {
    authEvents
} from "./authEvents";

import {
    getTokenExpiration,
    isTokenExpired
} from "./tokenUtils";

import {
    identityApi
} from "@/features/identity/api/identityApi";

import {
    getRolePermissions,
    type Permission
} from "@/config/permissions";

import ApiError from "@/api/ApiError";

import type {
    AuthStatus,
    CurrentUserData,
    LoginCredentials,
    Role
} from "@/types/auth";

import type {
    AuthContextValue
} from "./authTypes";

const AuthContext =
    createContext<AuthContextValue | null>(null);

type AuthProviderProps = {
    children: ReactNode;
};

export function AuthProvider({
    children
}: AuthProviderProps) {
    const [status, setStatus] =
        useState<AuthStatus>("unauthenticated");

    const [identity, setIdentity] =
        useState<CurrentUserData | null>(null);

    const [expiration, setExpiration] =
        useState<number | null>(null);

    const requestVersion = useRef(0);

    const loginController =
        useRef<AbortController | null>(null);

    const clearAuthentication = useCallback(() => {
        requestVersion.current += 1;

        loginController.current?.abort();
        loginController.current = null;

        tokenStore.clear();

        setIdentity(null);
        setExpiration(null);
        setStatus("unauthenticated");
    }, []);

    useEffect(() => {
        return authEvents.subscribe(
            clearAuthentication
        );
    }, [clearAuthentication]);

    useEffect(() => {
        if (expiration === null) {
            return;
        }

        let timer: ReturnType<typeof setTimeout>;

        function checkExpiration() {
            const remaining = expiration! - Date.now();

            if (remaining <= 0) {
                clearAuthentication();
                return;
            }

            timer = setTimeout(
                checkExpiration,
                Math.min(remaining, 2147483647)
            );
        }

        checkExpiration();

        return () => {
            clearTimeout(timer);
        };
    }, [expiration, clearAuthentication]);

    useEffect(() => {
        function checkSession() {
            const token = tokenStore.get();

            if (token && isTokenExpired(token)) {
                clearAuthentication();
            }
        }

        window.addEventListener(
            "focus",
            checkSession
        );

        document.addEventListener(
            "visibilitychange",
            checkSession
        );

        return () => {
            window.removeEventListener(
                "focus",
                checkSession
            );

            document.removeEventListener(
                "visibilitychange",
                checkSession
            );
        };
    }, [clearAuthentication]);

    const login = useCallback(
        async (credentials: LoginCredentials) => {
            clearAuthentication();

            const version = requestVersion.current;

            const controller = new AbortController();

            loginController.current = controller;

            setStatus("loading");

            try {
                const response = await identityApi.login(
                    credentials,
                    controller.signal
                );

                if (version !== requestVersion.current) {
                    return;
                }

                const token = response.data.token;

                const expiresAt =
                    getTokenExpiration(token);

                if (
                    expiresAt === null ||
                    expiresAt <= Date.now()
                ) {
                    throw new ApiError(
                        "An invalid authentication token was received.",
                        401,
                        "INVALID_TOKEN"
                    );
                }

                tokenStore.set(token);

                const currentUser =
                    await identityApi.getCurrentUser(
                        controller.signal
                    );

                if (version !== requestVersion.current) {
                    return;
                }
                if (expiresAt <= Date.now()) {
                    throw new ApiError(
                        "The authentication token has expired.",
                        401,
                        "INVALID_TOKEN"
                    );
                }
                if (!currentUser.data.user.isActive) {
                    throw new ApiError(
                        "This account is inactive.",
                        401,
                        "INACTIVE_ACCOUNT"
                    );
                }

                setIdentity(currentUser.data);
                setExpiration(expiresAt);
                setStatus("authenticated");
            } catch (error) {
                if (version === requestVersion.current) {
                    clearAuthentication();
                }

                throw error;
            } finally {
                if (
                    loginController.current === controller
                ) {
                    loginController.current = null;
                }
            }
        },
        [clearAuthentication]
    );

    const logout = useCallback(() => {
        clearAuthentication();
    }, [clearAuthentication]);

    const refreshUser = useCallback(async () => {
        const token = tokenStore.get();

        if (!token || isTokenExpired(token)) {
            clearAuthentication();
            return;
        }

        const version = requestVersion.current;

        try {
            const response =
                await identityApi.getCurrentUser();

            if (
                version !== requestVersion.current ||
                token !== tokenStore.get()
            ) {
                return;
            }

            if (!response.data.user.isActive) {
                clearAuthentication();
                return;
            }

            setIdentity(response.data);
        } catch (error) {
            if (
                version === requestVersion.current &&
                error instanceof ApiError &&
                error.isUnauthorized
            ) {
                clearAuthentication();
            }

            throw error;
        }
    }, [clearAuthentication]);

    const user = identity?.user ?? null;
    const advisorId = identity?.advisorId ?? null;
    const role = user?.role ?? null;

    const permissions = useMemo(
        () => role ? getRolePermissions(role) : [],
        [role]
    );

    const hasRole = useCallback(
        (...roles: Role[]) => {
            return role !== null &&
                roles.includes(role);
        },
        [role]
    );

    const hasPermission = useCallback(
        (permission: Permission) => {
            return permissions.includes(permission);
        },
        [permissions]
    );

    const value = useMemo<AuthContextValue>(
        () => ({
            status,
            user,
            advisorId,
            role,
            permissions,
            isAuthenticated:
                status === "authenticated",
            login,
            logout,
            refreshUser,
            hasRole,
            hasPermission
        }),
        [
            status,
            user,
            advisorId,
            role,
            permissions,
            login,
            logout,
            refreshUser,
            hasRole,
            hasPermission
        ]
    );

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used within AuthProvider."
        );
    }

    return context;
}