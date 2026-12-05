import {
    describe,
    it,
    expect,
    vi
} from "vitest";

import {
    render,
    screen
} from "@testing-library/react";

import RoleGuard from "@/auth/RoleGuard";

import {
    useAuth
} from "@/auth/AuthContext";

import {
    ROLES,
    type Role
} from "@/types/auth";

import {
    PERMISSIONS,
    getRolePermissions,
    type Permission
} from "@/config/permissions";

vi.mock("@/auth/AuthContext", () => ({
    useAuth: vi.fn()
}));

function mockAuth(
    role: Role | null
) {
    const permissions = role
        ? getRolePermissions(role)
        : [];

    vi.mocked(useAuth).mockReturnValue({
        status: role
            ? "authenticated"
            : "unauthenticated",

        user: null,
        role,
        advisorId: null,
        permissions,
        isAuthenticated: role !== null,

        login: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),

        hasRole: (...roles: Role[]) =>
            role !== null &&
            roles.includes(role),

        hasPermission: (permission: Permission) =>
            permissions.includes(permission)
    });
}

describe("RoleGuard", () => {
    it("renders content for an allowed role", () => {
        mockAuth(ROLES.ADVISOR);

        render(
            <RoleGuard roles={[ROLES.ADVISOR]}>
                <button>Create lead</button>
            </RoleGuard>
        );

        expect(
            screen.getByRole("button", {
                name: "Create lead"
            })
        ).toBeInTheDocument();
    });

    it("hides content from disallowed roles", () => {
        mockAuth(
            ROLES.MARKETING_SPECIALIST
        );

        render(
            <RoleGuard roles={[ROLES.ADVISOR]}>
                <button>Create lead</button>
            </RoleGuard>
        );

        expect(
            screen.queryByRole("button", {
                name: "Create lead"
            })
        ).not.toBeInTheDocument();
    });

    it("supports permission checks", () => {
        mockAuth(ROLES.ADMIN);

        render(
            <RoleGuard
                permissions={[
                    PERMISSIONS.MANAGE_USERS
                ]}
            >
                <button>Manage users</button>
            </RoleGuard>
        );

        expect(
            screen.getByRole("button", {
                name: "Manage users"
            })
        ).toBeInTheDocument();
    });

    it("displays fallback content when denied", () => {
        mockAuth(ROLES.ADVISOR);

        render(
            <RoleGuard
                roles={[ROLES.ADMIN]}
                fallback={<p>Access denied</p>}
            >
                <button>Manage users</button>
            </RoleGuard>
        );

        expect(
            screen.getByText("Access denied")
        ).toBeInTheDocument();
    });

    it("hides protected content from unauthenticated users", () => {
        mockAuth(null);

        render(
            <RoleGuard>
                <p>Private information</p>
            </RoleGuard>
        );

        expect(
            screen.queryByText(
                "Private information"
            )
        ).not.toBeInTheDocument();
    });
});