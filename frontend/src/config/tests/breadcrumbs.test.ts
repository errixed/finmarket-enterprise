import {
    describe,
    it,
    expect
} from "vitest";

import { getBreadcrumbs } from "@/config/breadcrumbs";
import { ROLES } from "@/types/auth";

describe("Workspace breadcrumbs", () => {
    it("displays the dashboard breadcrumb", () => {
        expect(
            getBreadcrumbs(
                "/dashboard",
                ROLES.ADVISOR
            )
        ).toEqual([
            {
                label: "Dashboard",
                href: undefined
            }
        ]);
    });

    it("displays nested administrator breadcrumbs", () => {
        const items = getBreadcrumbs(
            "/admin/users",
            ROLES.ADMIN
        );

        expect(
            items.map(item => item.label)
        ).toEqual([
            "Administration",
            "User Management"
        ]);
    });

    it("replaces MongoDB identifiers with detail labels", () => {
        const items = getBreadcrumbs(
            "/admin/users/507f1f77bcf86cd799439011",
            ROLES.ADMIN
        );

        expect(items[2].label).toBe("Details");
    });

    it("links authorized parent routes", () => {
        const items = getBreadcrumbs(
            "/leads/507f1f77bcf86cd799439011/edit",
            ROLES.ADVISOR
        );

        expect(items[0].href).toBe("/leads");
    });

    it("does not link unauthorized parent routes", () => {
        const items = getBreadcrumbs(
            "/leads/507f1f77bcf86cd799439011",
            ROLES.MARKETING_SPECIALIST
        );

        expect(items[0].href).toBeUndefined();
    });

    it("does not link the current page", () => {
        const items = getBreadcrumbs(
            "/account/security",
            ROLES.ADVISOR
        );

        expect(
            items[items.length - 1].href
        ).toBeUndefined();
    });
});