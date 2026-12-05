import {
    describe,
    it,
    expect
} from "vitest";

import {
    getNavigation,
    getActiveNavigationPath
} from "@/config/navigation";

import { canAccessRoute } from "@/config/routes";
import { ROLES, type Role } from "@/types/auth";

function getPaths(role: Role): string[] {
    return getNavigation(role)
        .flatMap(group => group.items)
        .map(item => item.href);
}

describe("Workspace navigation", () => {
    it("displays administrator navigation", () => {
        const paths = getPaths(ROLES.ADMIN);

        expect(paths).toContain("/dashboard");
        expect(paths).toContain("/admin/users");
        expect(paths).toContain("/admin/roles");
        expect(paths).toContain("/admin/assignments");
        expect(paths).toContain("/deliveries");
        expect(paths).toContain("/automations");
        expect(paths).toContain("/analytics");

        expect(paths).not.toContain("/leads");
        expect(paths).not.toContain("/campaigns");
        expect(paths).not.toContain("/templates");
        expect(paths).not.toContain("/collaboration");
    });

    it("displays advisor navigation", () => {
        const paths = getPaths(ROLES.ADVISOR);

        expect(paths).toContain("/dashboard");
        expect(paths).toContain("/leads");
        expect(paths).toContain("/campaigns");
        expect(paths).toContain("/templates");
        expect(paths).toContain("/deliveries");
        expect(paths).toContain("/automations");
        expect(paths).toContain("/analytics");
        expect(paths).toContain("/collaboration");
        expect(paths).toContain("/account/advisor-profile");

        expect(paths).not.toContain("/admin/users");
    });

    it("displays specialist navigation", () => {
        const paths = getPaths(
            ROLES.MARKETING_SPECIALIST
        );

        expect(paths).toContain("/dashboard");
        expect(paths).toContain("/campaigns");
        expect(paths).toContain("/templates");
        expect(paths).toContain("/deliveries");
        expect(paths).toContain("/automations");
        expect(paths).toContain("/analytics");
        expect(paths).toContain("/collaboration/invitations");

        expect(paths).not.toContain("/leads");
        expect(paths).not.toContain("/admin/users");
        expect(paths).not.toContain("/account/advisor-profile");
    });

    it("allows every role to manage its account", () => {
        for (const role of Object.values(ROLES)) {
            const paths = getPaths(role);

            expect(paths).toContain("/account");
            expect(paths).toContain("/account/security");
        }
    });

    it("does not display empty navigation groups", () => {
        for (const role of Object.values(ROLES)) {
            const groups = getNavigation(role);

            expect(
                groups.every(group => group.items.length > 0)
            ).toBe(true);
        }
    });

    it("does not display unauthorized routes", () => {
        for (const role of Object.values(ROLES)) {
            for (const path of getPaths(role)) {
                expect(
                    canAccessRoute(path, role)
                ).toBe(true);
            }
        }
    });

    it("does not contain duplicate navigation paths", () => {
        for (const role of Object.values(ROLES)) {
            const paths = getPaths(role);

            expect(
                new Set(paths).size
            ).toBe(paths.length);
        }
    });

    it("highlights the most specific active route", () => {
        expect(
            getActiveNavigationPath(
                "/account/advisor-profile",
                ROLES.ADVISOR
            )
        ).toBe("/account/advisor-profile");
    });

    it("highlights parent routes for detail pages", () => {
        expect(
            getActiveNavigationPath(
                "/campaigns/507f1f77bcf86cd799439011",
                ROLES.ADVISOR
            )
        ).toBe("/campaigns");
    });

    it("does not highlight unauthorized routes", () => {
        expect(
            getActiveNavigationPath(
                "/leads",
                ROLES.MARKETING_SPECIALIST
            )
        ).toBeNull();
    });
});