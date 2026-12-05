import type { ReactNode } from "react";

import GuestGuard from "@/auth/GuestGuard";
import AuthShell from "@/layouts/AuthShell";

type AuthLayoutProps = {
    children: ReactNode;
};

export default function AuthLayout({
    children
}: AuthLayoutProps) {
    return (
        <GuestGuard>
            <AuthShell>
                {children}
            </AuthShell>
        </GuestGuard>
    );
}