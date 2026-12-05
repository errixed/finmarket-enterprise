import type { Role } from "@/types/auth";

import {
    ROUTES,
    canAccessRoute
} from "./routes";

import { formatLabel } from "@/utils/formatters";

export type BreadcrumbItem = {
    label: string;
    href?: string;
};

const LABELS: Record<string, string> = {
    dashboard: "Dashboard",
    leads: "Lead Management",
    campaigns: "Campaigns",
    templates: "Templates",
    deliveries: "Deliveries",
    automations: "Automations",
    analytics: "Analytics",
    account: "My Account",
    security: "Security Settings",
    "advisor-profile": "Advisor Profile",
    collaboration: "Collaboration",
    invitations: "Invitations",
    admin: "Administration",
    users: "User Management",
    roles: "Roles & Permissions",
    assignments: "Relationships",
    create: "Create",
    edit: "Edit",
    history: "History",
    events: "Events",
    executions: "Executions",
    rules: "Rules"
};

const LINKABLE_PATHS = new Set<string>([
    ROUTES.DASHBOARD,
    ROUTES.LEADS,
    ROUTES.CAMPAIGNS,
    ROUTES.TEMPLATES,
    ROUTES.DELIVERIES,
    ROUTES.AUTOMATIONS,
    ROUTES.ANALYTICS,
    ROUTES.ACCOUNT,
    ROUTES.COLLABORATION,
    ROUTES.INVITATIONS,
    ROUTES.ADMIN_USERS,
    ROUTES.ADMIN_ROLES,
    ROUTES.ADMIN_ASSIGNMENTS
]);

export function getBreadcrumbs(
    pathname: string,
    role: Role
): BreadcrumbItem[] {
    const segments = pathname
        .split("/")
        .filter(Boolean);

    return segments.map((segment, index) => {
        const path = "/" +
            segments.slice(0, index + 1).join("/");

        const isLast =
            index === segments.length - 1;

        const isIdentifier =
            /^[a-f0-9]{24}$/i.test(segment) ||
            /^[a-f0-9]{8}-[a-f0-9-]{27}$/i.test(segment);

        const label = isIdentifier
            ? "Details"
            : LABELS[segment] ??
                formatLabel(segment);

        return {
            label,
            href:
                !isLast &&
                LINKABLE_PATHS.has(path) &&
                canAccessRoute(path, role)
                    ? path
                    : undefined
        };
    });
}