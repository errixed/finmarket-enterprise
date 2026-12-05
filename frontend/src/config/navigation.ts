import {
    LayoutDashboard,
    UsersRound,
    Megaphone,
    FileText,
    Send,
    Workflow,
    ChartNoAxesCombined,
    Handshake,
    UserRound,
    ShieldCheck,
    Settings,
    Mail,
    BriefcaseBusiness,
    type LucideIcon
} from "lucide-react";

import { ROLES, type Role } from "@/types/auth";
import { ROUTES, canAccessRoute } from "./routes";

export type NavigationItem = {
    label: string;
    href: string;
    icon: LucideIcon;
    roles: readonly Role[];
};

export type NavigationGroup = {
    label: string;
    items: readonly NavigationItem[];
};

const ALL_ROLES = [
    ROLES.ADMIN,
    ROLES.ADVISOR,
    ROLES.MARKETING_SPECIALIST
] as const;

const ADVISOR_AND_SPECIALIST = [
    ROLES.ADVISOR,
    ROLES.MARKETING_SPECIALIST
] as const;

export const NAVIGATION: readonly NavigationGroup[] = [
    {
        label: "Overview",
        items: [
            {
                label: "Dashboard",
                href: ROUTES.DASHBOARD,
                icon: LayoutDashboard,
                roles: ALL_ROLES
            }
        ]
    },
    {
        label: "Marketing",
        items: [
            {
                label: "Lead Management",
                href: ROUTES.LEADS,
                icon: UsersRound,
                roles: [ROLES.ADVISOR]
            },
            {
                label: "Campaigns",
                href: ROUTES.CAMPAIGNS,
                icon: Megaphone,
                roles: [ROLES.ADVISOR]
            },
            {
                label: "Assigned Campaigns",
                href: ROUTES.CAMPAIGNS,
                icon: Megaphone,
                roles: [ROLES.MARKETING_SPECIALIST]
            },
            {
                label: "Templates",
                href: ROUTES.TEMPLATES,
                icon: FileText,
                roles: ADVISOR_AND_SPECIALIST
            },
            {
                label: "Deliveries",
                href: ROUTES.DELIVERIES,
                icon: Send,
                roles: ALL_ROLES
            },
            {
                label: "Automations",
                href: ROUTES.AUTOMATIONS,
                icon: Workflow,
                roles: ALL_ROLES
            },
            {
                label: "Analytics",
                href: ROUTES.ANALYTICS,
                icon: ChartNoAxesCombined,
                roles: ALL_ROLES
            }
        ]
    },
    {
        label: "Collaboration",
        items: [
            {
                label: "Specialist Relationships",
                href: ROUTES.COLLABORATION,
                icon: Handshake,
                roles: [ROLES.ADVISOR]
            },
            {
                label: "Invitations",
                href: ROUTES.INVITATIONS,
                icon: Mail,
                roles: [ROLES.MARKETING_SPECIALIST]
            }
        ]
    },
    {
        label: "Administration",
        items: [
            {
                label: "User Management",
                href: ROUTES.ADMIN_USERS,
                icon: UsersRound,
                roles: [ROLES.ADMIN]
            },
            {
                label: "Roles & Permissions",
                href: ROUTES.ADMIN_ROLES,
                icon: ShieldCheck,
                roles: [ROLES.ADMIN]
            },
            {
                label: "Relationships",
                href: ROUTES.ADMIN_ASSIGNMENTS,
                icon: Handshake,
                roles: [ROLES.ADMIN]
            }
        ]
    },
    {
        label: "Account",
        items: [
            {
                label: "My Account",
                href: ROUTES.ACCOUNT,
                icon: UserRound,
                roles: ALL_ROLES
            },
            {
                label: "Advisor Profile",
                href: ROUTES.ADVISOR_PROFILE,
                icon: BriefcaseBusiness,
                roles: [ROLES.ADVISOR]
            },
            {
                label: "Security Settings",
                href: ROUTES.ACCOUNT_SECURITY,
                icon: Settings,
                roles: ALL_ROLES
            }
        ]
    }
];

export function getNavigation(
    role: Role
): NavigationGroup[] {
    return NAVIGATION
        .map(group => ({
            ...group,
            items: group.items.filter(item =>
                item.roles.includes(role) &&
                canAccessRoute(item.href, role)
            )
        }))
        .filter(group => group.items.length > 0);
}

export function getActiveNavigationPath(
    pathname: string,
    role: Role
): string | null {
    const items = getNavigation(role)
        .flatMap(group => group.items);

    return items
        .filter(item =>
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`)
        )
        .sort(
            (first, second) =>
                second.href.length - first.href.length
        )[0]?.href ?? null;
}