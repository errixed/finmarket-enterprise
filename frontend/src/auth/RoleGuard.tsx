"use client";

import type {
    ReactNode
} from "react";

import {
    useAuth
} from "./AuthContext";

import type {
    Role
} from "@/types/auth";

import type {
    Permission
} from "@/config/permissions";

type RoleGuardProps = {
    roles?: readonly Role[];
    permissions?: readonly Permission[];
    children: ReactNode;
    fallback?: ReactNode;
};

export default function RoleGuard({
    roles,
    permissions,
    children,
    fallback = null
}: RoleGuardProps) {
    const {
        isAuthenticated,
        hasRole,
        hasPermission
    } = useAuth();

    if (!isAuthenticated) {
        return <>{fallback}</>;
    }

    if (roles && !hasRole(...roles)) {
        return <>{fallback}</>;
    }

    if (
        permissions &&
        !permissions.every(hasPermission)
    ) {
        return <>{fallback}</>;
    }

    return <>{children}</>;
}