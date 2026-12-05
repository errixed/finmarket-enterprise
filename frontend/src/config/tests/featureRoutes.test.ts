import {
    describe,
    it,
    expect
} from "vitest";

import {
    ROUTES,
    routePaths,
    canAccessRoute,
    isWorkspaceRoute,
    getAuthorizedRedirect
} from "@/config/routes";

import { ROLES } from "@/types/auth";

const ID = "507f1f77bcf86cd799439011";

describe("Feature route authorization", () => {
    it("allows advisors to manage relationships", () => {
        expect(
            canAccessRoute(
                ROUTES.COLLABORATION,
                ROLES.ADVISOR
            )
        ).toBe(true);
    });

    it("denies specialists access to advisor relationship management", () => {
        expect(
            canAccessRoute(
                ROUTES.COLLABORATION,
                ROLES.MARKETING_SPECIALIST
            )
        ).toBe(false);
    });

    it("allows specialists to access invitations", () => {
        expect(
            canAccessRoute(
                ROUTES.INVITATIONS,
                ROLES.MARKETING_SPECIALIST
            )
        ).toBe(true);
    });

    it("denies advisors access to the specialist invitation page", () => {
        expect(
            canAccessRoute(
                ROUTES.INVITATIONS,
                ROLES.ADVISOR
            )
        ).toBe(false);
    });
    it("allows advisors to create campaigns", () => {
        expect(
            canAccessRoute(
                ROUTES.CAMPAIGNS_CREATE,
                ROLES.ADVISOR
            )
        ).toBe(true);
    });

    it("denies specialists from creating campaigns", () => {
        expect(
            canAccessRoute(
                ROUTES.CAMPAIGNS_CREATE,
                ROLES.MARKETING_SPECIALIST
            )
        ).toBe(false);
    });

    it("denies specialists from creating templates", () => {
        expect(
            canAccessRoute(
                ROUTES.TEMPLATES_CREATE,
                ROLES.MARKETING_SPECIALIST
            )
        ).toBe(false);
    });

    it("denies administrators from creating deliveries", () => {
        expect(
            canAccessRoute(
                ROUTES.DELIVERIES_CREATE,
                ROLES.ADMIN
            )
        ).toBe(false);
    });

    it("allows advisors and specialists to access delivery forms", () => {
        expect(
            canAccessRoute(
                ROUTES.DELIVERIES_CREATE,
                ROLES.ADVISOR
            )
        ).toBe(true);

        expect(
            canAccessRoute(
                ROUTES.DELIVERIES_CREATE,
                ROLES.MARKETING_SPECIALIST
            )
        ).toBe(true);
    });

    it("allows administrators to view delivery details", () => {
        expect(
            canAccessRoute(
                routePaths.deliveryDetails(ID),
                ROLES.ADMIN
            )
        ).toBe(true);
    });

    it("denies specialists from managing campaign assignments", () => {
        expect(
            canAccessRoute(
                routePaths.campaignSpecialists(ID),
                ROLES.MARKETING_SPECIALIST
            )
        ).toBe(false);
    });

    it("allows advisors to manage campaign assignments", () => {
        expect(
            canAccessRoute(
                routePaths.campaignSpecialists(ID),
                ROLES.ADVISOR
            )
        ).toBe(true);
    });

    it("denies administrators from creating automation rules", () => {
        expect(
            canAccessRoute(
                ROUTES.AUTOMATIONS_CREATE,
                ROLES.ADMIN
            )
        ).toBe(false);
    });

    it("denies administrators from editing automation rules", () => {
        expect(
            canAccessRoute(
                routePaths.automationEdit(ID),
                ROLES.ADMIN
            )
        ).toBe(false);
    });

    it("denies specialists from creating automation rules", () => {
        expect(
            canAccessRoute(
                ROUTES.AUTOMATIONS_CREATE,
                ROLES.MARKETING_SPECIALIST
            )
        ).toBe(false);
    });

    it("allows administrators to view automation executions", () => {
        expect(
            canAccessRoute(
                ROUTES.AUTOMATION_EXECUTIONS,
                ROLES.ADMIN
            )
        ).toBe(true);
    });

    it("rejects malformed resource identifiers", () => {
        expect(
            isWorkspaceRoute("/leads/not-an-id")
        ).toBe(false);
    });

    it("rejects undefined nested routes", () => {
        expect(
            isWorkspaceRoute(
                `/leads/${ID}/unsupported`
            )
        ).toBe(false);
    });

    it("supports valid dynamic routes", () => {
        expect(
            isWorkspaceRoute(
                routePaths.leadEdit(ID)
            )
        ).toBe(true);
    });

    it("normalizes trailing slashes", () => {
        expect(
            canAccessRoute(
                "/leads/",
                ROLES.ADVISOR
            )
        ).toBe(true);
    });

    it("rejects unauthorized mutation redirects", () => {
        expect(
            getAuthorizedRedirect(
                ROUTES.DELIVERIES_CREATE,
                ROLES.ADMIN
            )
        ).toBe(ROUTES.ADMIN_USERS);
    });

    it("rejects undefined redirect destinations", () => {
        expect(
            getAuthorizedRedirect(
                "/leads/unsupported",
                ROLES.ADVISOR
            )
        ).toBe(ROUTES.DASHBOARD);
    });
});

describe("Shared resource paths", () => {
    it("builds advisor detail paths", () => {
        expect(
            routePaths.advisorDetails(ID)
        ).toBe(`/advisors/${ID}`);
    });

    it("builds lead edit paths", () => {
        expect(
            routePaths.leadEdit(ID)
        ).toBe(`/leads/${ID}/edit`);
    });

    it("builds campaign audience paths", () => {
        expect(
            routePaths.campaignAudience(ID)
        ).toBe(`/campaigns/${ID}/audience`);
    });

    it("builds cross-module delivery links", () => {
        expect(
            routePaths.createDelivery(ID)
        ).toBe(
            `/deliveries/create?campaignId=${ID}`
        );
    });

    it("supports delivery forms without a campaign", () => {
        expect(
            routePaths.createDelivery()
        ).toBe("/deliveries/create");
    });

    it("rejects invalid identifiers", () => {
        expect(() =>
            routePaths.leadDetails("../admin")
        ).toThrow("Invalid resource identifier.");
    });
});