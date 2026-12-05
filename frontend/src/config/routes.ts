import {
    ROLES,
    type Role
} from "@/types/auth";
import { encodeResourceId } from "@/utils/identifiers";

export const ROUTES = {
    HOME: "/",
    LOGIN: "/login",
    REGISTER: "/register",
    ADVISORS: "/advisors",

    DASHBOARD: "/dashboard",

    LEADS: "/leads",
    LEADS_CREATE: "/leads/create",

    CAMPAIGNS: "/campaigns",
    CAMPAIGNS_CREATE: "/campaigns/create",

    TEMPLATES: "/templates",
    TEMPLATES_CREATE: "/templates/create",

    DELIVERIES: "/deliveries",
    DELIVERIES_CREATE: "/deliveries/create",

    AUTOMATIONS: "/automations",
    AUTOMATIONS_CREATE: "/automations/create",
    AUTOMATION_EVENTS: "/automations/events",
    AUTOMATION_EXECUTIONS: "/automations/executions",

    ANALYTICS: "/analytics",

    ACCOUNT: "/account",
    ACCOUNT_SECURITY: "/account/security",
    ADVISOR_PROFILE: "/account/advisor-profile",

    COLLABORATION: "/collaboration",
    INVITATIONS: "/collaboration/invitations",

    ADMIN: "/admin",
    ADMIN_USERS: "/admin/users",
    ADMIN_ROLES: "/admin/roles",
    ADMIN_ASSIGNMENTS: "/admin/assignments",

    UNAUTHORIZED: "/unauthorized"
} as const;

const ALL_ROLES: readonly Role[] = [
    ROLES.ADMIN,
    ROLES.ADVISOR,
    ROLES.MARKETING_SPECIALIST
];

const ADVISOR_AND_SPECIALIST: readonly Role[] = [
    ROLES.ADVISOR,
    ROLES.MARKETING_SPECIALIST
];

export type RouteAccessRule = {
    path: string;
    roles: readonly Role[];
};

export const ROUTE_ACCESS: readonly RouteAccessRule[] = [
    {
        path: ROUTES.DASHBOARD,
        roles: ALL_ROLES
    },
    {
        path: ROUTES.LEADS,
        roles: [ROLES.ADVISOR]
    },
    {
        path: ROUTES.CAMPAIGNS,
        roles: ADVISOR_AND_SPECIALIST
    },
    {
        path: ROUTES.TEMPLATES,
        roles: ADVISOR_AND_SPECIALIST
    },
    {
        path: ROUTES.DELIVERIES,
        roles: ALL_ROLES
    },
    {
        path: ROUTES.AUTOMATIONS,
        roles: ALL_ROLES
    },
    {
        path: ROUTES.ANALYTICS,
        roles: ALL_ROLES
    },
    {
        path: ROUTES.ADVISOR_PROFILE,
        roles: [ROLES.ADVISOR]
    },
    {
        path: ROUTES.ACCOUNT,
        roles: ALL_ROLES
    },
    {
        path: ROUTES.INVITATIONS,
        roles: [ROLES.MARKETING_SPECIALIST]
    },
    {
        path: ROUTES.COLLABORATION,
        roles: [ROLES.ADVISOR]
    },
    {
        path: ROUTES.ADMIN,
        roles: [ROLES.ADMIN]
    },
    {
        path: "/campaigns/create",
        roles: [ROLES.ADVISOR]
    },
    {
        path: "/templates/create",
        roles: [ROLES.ADVISOR]
    },
    {
        path: "/deliveries/create",
        roles: ADVISOR_AND_SPECIALIST
    },
    {
        path: "/automations/create",
        roles: [ROLES.ADVISOR]
    },
];

type DynamicRouteAccessRule = {
    pattern: RegExp;
    roles: readonly Role[];
};

export const DYNAMIC_ROUTE_ACCESS:
    readonly DynamicRouteAccessRule[] = [
        {
            pattern: /^\/campaigns\/[^/]+\/specialists\/?$/,
            roles: [ROLES.ADVISOR]
        },
        {
            pattern: /^\/campaigns\/[^/]+\/edit\/?$/,
            roles: ADVISOR_AND_SPECIALIST
        },
        {
            pattern: /^\/automations\/[^/]+\/edit\/?$/,
            roles: ADVISOR_AND_SPECIALIST
        }
    ];

export function getRouteAccess(
    pathname: string
): RouteAccessRule | undefined {
    return [...ROUTE_ACCESS]
        .sort(
            (first, second) =>
                second.path.length -
                first.path.length
        )
        .find(rule => {
            return pathname === rule.path ||
                pathname.startsWith(
                    `${rule.path}/`
                );
        });
}

const WORKSPACE_ROUTE_PATTERNS: readonly RegExp[] = [
    /^\/dashboard$/,

    /^\/leads$/,
    /^\/leads\/create$/,
    /^\/leads\/[a-f0-9]{24}$/i,
    /^\/leads\/[a-f0-9]{24}\/edit$/i,

    /^\/campaigns$/,
    /^\/campaigns\/create$/,
    /^\/campaigns\/[a-f0-9]{24}$/i,
    /^\/campaigns\/[a-f0-9]{24}\/edit$/i,
    /^\/campaigns\/[a-f0-9]{24}\/audience$/i,
    /^\/campaigns\/[a-f0-9]{24}\/specialists$/i,

    /^\/templates$/,
    /^\/templates\/create$/,
    /^\/templates\/[a-f0-9]{24}$/i,

    /^\/deliveries$/,
    /^\/deliveries\/create$/,
    /^\/deliveries\/[a-f0-9]{24}$/i,

    /^\/automations$/,
    /^\/automations\/create$/,
    /^\/automations\/events$/,
    /^\/automations\/executions$/,
    /^\/automations\/[a-f0-9]{24}$/i,
    /^\/automations\/[a-f0-9]{24}\/edit$/i,

    /^\/analytics$/,

    /^\/account$/,
    /^\/account\/security$/,
    /^\/account\/advisor-profile$/,

    /^\/collaboration$/,
    /^\/collaboration\/invitations$/,

    /^\/admin$/,
    /^\/admin\/users$/,
    /^\/admin\/users\/[a-f0-9]{24}$/i,
    /^\/admin\/roles$/,
    /^\/admin\/assignments$/
];

export function isWorkspaceRoute(
    pathname: string
): boolean {
    const normalized =
        pathname.replace(/\/+$/, "") || "/";

    return WORKSPACE_ROUTE_PATTERNS.some(pattern =>
        pattern.test(normalized)
    );
}
export function canAccessRoute(
    pathname: string,
    role: Role
): boolean {
    const normalized =
        pathname.replace(/\/+$/, "") || "/";

    if (!isWorkspaceRoute(normalized)) {
        return false;
    }

    const dynamicRule =
        DYNAMIC_ROUTE_ACCESS.find(rule =>
            rule.pattern.test(normalized)
        );

    if (dynamicRule) {
        return dynamicRule.roles.includes(role);
    }

    const rule = getRouteAccess(normalized);

    return rule?.roles.includes(role) ?? false;
}
export function getRoleLandingPage(
    role: Role
): string {
    switch (role) {
        case ROLES.ADMIN:
            return ROUTES.ADMIN_USERS;

        case ROLES.ADVISOR:
        case ROLES.MARKETING_SPECIALIST:
            return ROUTES.DASHBOARD;
    }
}

export function getAuthorizedRedirect(
    requestedPath: string | null,
    role: Role
): string {
    if (
        !requestedPath ||
        !requestedPath.startsWith("/") ||
        requestedPath.startsWith("//") ||
        requestedPath.includes("\\") ||
        requestedPath.includes("%") ||
        /[\u0000-\u0020\u007f]/.test(requestedPath)
    ) {
        return getRoleLandingPage(role);
    }

    try {
        const base = "https://finmarket.invalid";

        const url = new URL(
            requestedPath,
            base
        );

        if (
            url.origin !== base ||
            !canAccessRoute(url.pathname, role)
        ) {
            return getRoleLandingPage(role);
        }

        return `${url.pathname}${url.search}${url.hash}`;
    } catch {
        return getRoleLandingPage(role);
    }
}

export const routePaths = {
    advisorDetails(id: string): string {
        return `${ROUTES.ADVISORS}/${encodeResourceId(id)}`;
    },

    leadDetails(id: string): string {
        return `${ROUTES.LEADS}/${encodeResourceId(id)}`;
    },

    leadEdit(id: string): string {
        return `${ROUTES.LEADS}/${encodeResourceId(id)}/edit`;
    },

    campaignDetails(id: string): string {
        return `${ROUTES.CAMPAIGNS}/${encodeResourceId(id)}`;
    },

    campaignEdit(id: string): string {
        return `${ROUTES.CAMPAIGNS}/${encodeResourceId(id)}/edit`;
    },

    campaignAudience(id: string): string {
        return `${ROUTES.CAMPAIGNS}/${encodeResourceId(id)}/audience`;
    },

    campaignSpecialists(id: string): string {
        return `${ROUTES.CAMPAIGNS}/${encodeResourceId(id)}/specialists`;
    },

    templateDetails(id: string): string {
        return `${ROUTES.TEMPLATES}/${encodeResourceId(id)}`;
    },

    deliveryDetails(id: string): string {
        return `${ROUTES.DELIVERIES}/${encodeResourceId(id)}`;
    },

    createDelivery(campaignId?: string): string {
        if (!campaignId) {
            return ROUTES.DELIVERIES_CREATE;
        }

        const query = new URLSearchParams({
            campaignId: encodeResourceId(campaignId)
        });

        return `${ROUTES.DELIVERIES_CREATE}?${query.toString()}`;
    },

    automationDetails(id: string): string {
        return `${ROUTES.AUTOMATIONS}/${encodeResourceId(id)}`;
    },

    automationEdit(id: string): string {
        return `${ROUTES.AUTOMATIONS}/${encodeResourceId(id)}/edit`;
    },

    adminUserDetails(id: string): string {
        return `${ROUTES.ADMIN_USERS}/${encodeResourceId(id)}`;
    }
};