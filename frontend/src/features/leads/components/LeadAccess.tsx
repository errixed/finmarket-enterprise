"use client";
import type { ReactNode } from "react";
import RoleGuard from "@/auth/RoleGuard";
import { ErrorState } from "@/components/ui";

export default function LeadAccess({children}: {children: ReactNode}) {
    return <RoleGuard roles={["ADVISOR"]} fallback={<ErrorState title="Access denied" message="Only financial advisors can access their own leads." />}>{children}</RoleGuard>;
}
