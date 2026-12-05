"use client";

import type { ReactNode } from "react";

import {
    AuthProvider,
    useAuth
} from "@/auth/AuthContext";

import ToastProvider from "@/components/ui/ToastProvider";

function SessionProviders({
    children
}: {
    children: ReactNode;
}) {
    const { user } = useAuth();

    const sessionKey = user?.id ?? "guest";

    return (
        <ToastProvider key={sessionKey}>
            {children}
        </ToastProvider>
    );
}

export default function AppProviders({
    children
}: {
    children: ReactNode;
}) {
    return (
        <AuthProvider>
            <SessionProviders>
                {children}
            </SessionProviders>
        </AuthProvider>
    );
}