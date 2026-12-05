import {
    describe,
    it,
    expect
} from "vitest";

import {
    ROUTES,
    canAccessRoute,
    getRoleLandingPage,
    getAuthorizedRedirect
} from "@/config/routes";

import {
    ROLES
} from "@/types/auth";

describe("Route authorization", () => {
    it("allows every role to access the dashboard", () => {
        for (const role of Object.values(ROLES)) {
            expect(
                canAccessRoute(
                    ROUTES.DASHBOARD,
                    role
                )
            ).toBe(true);
        }
    });

    it("allows advisors to access leads", () => {
        expect(
            canAccessRoute(
                ROUTES.LEADS,
                ROLES.ADVISOR
            )
        ).toBe(true);
    });

    it("denies specialists access to leads", () => {
        expect(
            canAccessRoute(
                ROUTES.LEADS,
                ROLES.MARKETING_SPECIALIST
            )
        ).toBe(false);
    });

    it("denies administrators access to leads", () => {
        expect(
            canAccessRoute(
                ROUTES.LEADS,
                ROLES.ADMIN
            )
        ).toBe(false);
    });

    it("allows only administrators to access admin users", () => {
        expect(
            canAccessRoute(
                ROUTES.ADMIN_USERS,
                ROLES.ADMIN
            )
        ).toBe(true);

        expect(
            canAccessRoute(
                ROUTES.ADMIN_USERS,
                ROLES.ADVISOR
            )
        ).toBe(false);

        expect(
            canAccessRoute(
                ROUTES.ADMIN_USERS,
                ROLES.MARKETING_SPECIALIST
            )
        ).toBe(false);
    });

    it("denies unauthorized nested routes", () => {
        expect(
            canAccessRoute(
                "/admin/users/123",
                ROLES.ADVISOR
            )
        ).toBe(false);
    });

    it("allows only advisors to manage advisor profiles", () => {
        expect(
            canAccessRoute(
                ROUTES.ADVISOR_PROFILE,
                ROLES.ADVISOR
            )
        ).toBe(true);

        expect(
            canAccessRoute(
                ROUTES.ADVISOR_PROFILE,
                ROLES.ADMIN
            )
        ).toBe(false);

        expect(
            canAccessRoute(
                ROUTES.ADVISOR_PROFILE,
                ROLES.MARKETING_SPECIALIST
            )
        ).toBe(false);
    });

    it("denies unknown workspace routes", () => {
        expect(
            canAccessRoute(
                "/unknown",
                ROLES.ADMIN
            )
        ).toBe(false);
    });

    it("does not authorize similar path names", () => {
        expect(
            canAccessRoute(
                "/leads-private",
                ROLES.ADVISOR
            )
        ).toBe(false);
    });

    it("returns the correct role landing pages", () => {
        expect(
            getRoleLandingPage(ROLES.ADMIN)
        ).toBe(ROUTES.ADMIN_USERS);

        expect(
            getRoleLandingPage(ROLES.ADVISOR)
        ).toBe(ROUTES.DASHBOARD);

        expect(
            getRoleLandingPage(
                ROLES.MARKETING_SPECIALIST
            )
        ).toBe(ROUTES.DASHBOARD);
    });

    it("preserves authorized redirect destinations", () => {
        expect(
            getAuthorizedRedirect(
                "/leads?page=2",
                ROLES.ADVISOR
            )
        ).toBe("/leads?page=2");
    });

    it("rejects unauthorized redirect destinations", () => {
        expect(
            getAuthorizedRedirect(
                "/admin/users",
                ROLES.ADVISOR
            )
        ).toBe(ROUTES.DASHBOARD);
    });

    it("rejects external redirect destinations", () => {
        const destinations = [
            "https://example.com",
            "//example.com",
            "/\\example.com",
            "javascript:alert(1)",
            "/%2Fexample.com",
            "/\t/example.com"
        ];

        for (const destination of destinations) {
            expect(
                getAuthorizedRedirect(
                    destination,
                    ROLES.ADVISOR
                )
            ).toBe(ROUTES.DASHBOARD);
        }
    });
});