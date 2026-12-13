import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { vi } from "vitest";

import { ToastProvider } from "@/components/ui";
import { useAuth } from "@/auth/AuthContext";
import type { Role } from "@/types/auth";

import type { AnalyticsSummary, AutomationRule } from "../api/automationTypes";

// Shared helpers for the automation feature tests. The tests mock
// "@/auth/AuthContext", "next/navigation" and "../api/automationApi".

export function mockRole(role: Role) {
    vi.mocked(useAuth).mockReturnValue({
        status: "authenticated",
        user: {
            id: "64b000000000000000000001",
            name: "Test User",
            email: "user@example.com",
            role,
            isActive: true,
            createdAt: "2026-12-01T00:00:00Z",
            updatedAt: "2026-12-01T00:00:00Z"
        },
        advisorId: role === "ADVISOR" ? "64b000000000000000000009" : null,
        role,
        permissions: [],
        isAuthenticated: true,
        login: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
        hasRole: (...roles: Role[]) => roles.includes(role),
        hasPermission: () => false
    } as ReturnType<typeof useAuth>);
}

export function renderWithToast(ui: ReactElement) {
    return render(<ToastProvider>{ui}</ToastProvider>);
}

export const ok = <T,>(data: T, total?: number) => ({
    success: true as const,
    data,
    ...(total !== undefined
        ? { count: Array.isArray(data) ? data.length : 1, pagination: { page: 1, limit: 20, total, totalPages: 1 } }
        : {})
});

export const rule = (overrides: Partial<AutomationRule> = {}): AutomationRule => ({
    _id: "64b0000000000000000000a1",
    ownerId: "64b000000000000000000001",
    name: "Welcome new leads",
    description: "Says hello",
    trigger: "LEAD_CREATED",
    action: "CREATE_NOTIFICATION",
    campaignId: null,
    delayMinutes: 0,
    enabled: true,
    actionConfig: { subject: "", body: "" },
    allowSpecialistToggle: false,
    executionCount: 2,
    lastExecutedAt: null,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    ...overrides
});

export const summary = (overrides: Partial<AnalyticsSummary["business"]> = {}): AnalyticsSummary => ({
    scope: { role: "ADVISOR", level: "OWN_RESOURCES" },
    rules: { total: 3, enabled: 2, disabled: 1, byTrigger: { LEAD_CREATED: 3 }, byAction: {} },
    events: { total: 10, withMatchingRules: 6, byType: { LEAD_CREATED: 10 }, byProcessingStatus: {} },
    simulatedActions: { total: 4, byAction: {} },
    executedActions: { total: 6, byAction: {}, byStatus: { COMPLETED: 5, UNCERTAIN: 1 } },
    business: {
        leads: { total: 8, byStatus: { NEW: 6, CONVERTED: 2 }, consultationRequests: 1, converted: 2, conversionRate: 25 },
        campaigns: { total: 3, byStatus: {}, active: 2, completed: 1 },
        deliveries: { total: 12, byStatus: {}, sent: 10, failed: 2 },
        ...overrides
    },
    generatedAt: "2026-12-05T12:00:00Z"
});
