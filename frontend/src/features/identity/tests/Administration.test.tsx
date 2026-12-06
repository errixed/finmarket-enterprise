import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    render,
    screen,
    waitFor,
    within
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import AdminUsersPage from "../pages/AdminUsersPage";
import AdminUserDetailsPage from "../pages/AdminUserDetailsPage";
import AdminRolesPage from "../pages/AdminRolesPage";
import AdminAssignmentsPage from "../pages/AdminAssignmentsPage";

import { adminApi } from "../api/adminApi";

import type { User } from "@/types/auth";
import type { Relationship } from "../types/identity";

const mocks = vi.hoisted(() => ({
    adminId: "507f1f77bcf86cd799439011",
    success: vi.fn()
}));

vi.mock("@/auth/AuthContext", () => ({
    useAuth: () => ({
        user: {
            id: mocks.adminId,
            role: "ADMIN"
        }
    })
}));

vi.mock("../api/adminApi", () => ({
    adminApi: {
        listUsers: vi.fn(),
        getUser: vi.fn(),
        updateUserStatus: vi.fn(),
        getUserPermissions: vi.fn(),
        listRoles: vi.fn(),
        listAssignments: vi.fn(),
        revokeAssignment: vi.fn()
    }
}));

vi.mock("@/components/ui", async importOriginal => {
    const actual =
        await importOriginal<typeof import("@/components/ui")>();

    return {
        ...actual,
        useToast: () => ({
            success: mocks.success
        })
    };
});

const administrator: User = {
    id: "507f1f77bcf86cd799439011",
    name: "Test Administrator",
    email: "admin@example.com",
    role: "ADMIN",
    isActive: true,
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z"
};

const advisor: User = {
    ...administrator,
    id: "507f1f77bcf86cd799439012",
    name: "Test Advisor",
    email: "advisor@example.com",
    role: "ADVISOR"
};

const specialist: User = {
    ...administrator,
    id: "507f1f77bcf86cd799439013",
    name: "Test Specialist",
    email: "specialist@example.com",
    role: "MARKETING_SPECIALIST",
    isActive: false
};

const relationship: Relationship = {
    _id: "507f1f77bcf86cd799439014",
    advisorId: {
        _id: "507f1f77bcf86cd799439015",
        userId: {
            _id: advisor.id,
            name: advisor.name
        }
    },
    specialistUserId: {
        _id: specialist.id,
        name: specialist.name,
        email: specialist.email
    },
    status: "ACCEPTED",
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z"
};

beforeEach(() => {
    vi.resetAllMocks();

    vi.mocked(adminApi.listUsers)
        .mockResolvedValue({
            success: true,
            data: [
                administrator,
                advisor,
                specialist
            ]
        });

    vi.mocked(adminApi.getUser)
        .mockResolvedValue({
            success: true,
            data: advisor
        });

    vi.mocked(adminApi.getUserPermissions)
        .mockResolvedValue({
            success: true,
            data: {
                userId: advisor.id,
                role: "ADVISOR",
                isActive: true,
                permissions: [
                    "MANAGE_OWN_PROFILE"
                ]
            }
        });

    vi.mocked(adminApi.listRoles)
        .mockResolvedValue({
            success: true,
            data: [
                {
                    role: "ADMIN",
                    permissions: ["MANAGE_USERS"]
                },
                {
                    role: "ADVISOR",
                    permissions: ["MANAGE_OWN_PROFILE"]
                },
                {
                    role: "MARKETING_SPECIALIST",
                    permissions: ["RESPOND_TO_INVITATIONS"]
                }
            ]
        });

    vi.mocked(adminApi.listAssignments)
        .mockResolvedValue({
            success: true,
            data: [relationship]
        });
});

describe("Administrator User Management", () => {
    it("displays users returned by the backend", async () => {
        render(<AdminUsersPage />);

        expect(
            await screen.findByText("Test Administrator")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Test Advisor")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Test Specialist")
        ).toBeInTheDocument();
    });

    it("filters users by search text", async () => {
        render(<AdminUsersPage />);

        await screen.findByText("Test Advisor");

        const user = userEvent.setup();

        await user.type(
            screen.getByRole("textbox", {
                name: "Search users"
            }),
            "advisor@example.com"
        );

        expect(
            screen.getByText("Test Advisor")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Test Specialist")
        ).not.toBeInTheDocument();
    });

    it("filters inactive accounts", async () => {
        render(<AdminUsersPage />);

        await screen.findByText("Test Advisor");

        const user = userEvent.setup();

        await user.selectOptions(
            screen.getByRole("combobox", {
                name: "Status"
            }),
            "INACTIVE"
        );

        expect(
            screen.getByText("Test Specialist")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Test Advisor")
        ).not.toBeInTheDocument();
    });

    it("does not offer self-deactivation", async () => {
        render(<AdminUsersPage />);

        const name =
            await screen.findByText("Test Administrator");

        const row = name.closest("tr");

        expect(row).not.toBeNull();

        expect(
            within(row!).queryByRole("button", {
                name: "Deactivate"
            })
        ).not.toBeInTheDocument();
    });

    it("deactivates an account only after confirmation", async () => {
        vi.mocked(adminApi.updateUserStatus)
            .mockResolvedValue({
                success: true,
                data: {
                    ...advisor,
                    isActive: false
                }
            });

        render(<AdminUsersPage />);

        const user = userEvent.setup();

        const name =
            await screen.findByText("Test Advisor");

        const row = name.closest("tr");

        expect(row).not.toBeNull();

        await user.click(
            within(row!).getByRole("button", {
                name: "Deactivate"
            })
        );

        expect(adminApi.updateUserStatus)
            .not.toHaveBeenCalled();

        await user.click(
            within(screen.getByRole("dialog"))
                .getByRole("button", {
                    name: "Deactivate"
                })
        );

        await waitFor(() => {
            expect(adminApi.updateUserStatus)
                .toHaveBeenCalledWith(
                    advisor.id,
                    false
                );
        });
    });
});

describe("Administrator User Details", () => {
    it("displays account details and effective permissions", async () => {
        render(
            <AdminUserDetailsPage id={advisor.id} />
        );

        expect(
            await screen.findByText("advisor@example.com")
        ).toBeInTheDocument();

        expect(
            screen.getByText("MANAGE_OWN_PROFILE")
        ).toBeInTheDocument();
    });

    it("rejects malformed user identifiers", () => {
        render(
            <AdminUserDetailsPage id="invalid-id" />
        );

        expect(
            screen.getByText(
                "The requested user identifier is invalid."
            )
        ).toBeInTheDocument();

        expect(adminApi.getUser)
            .not.toHaveBeenCalled();
    });
});

describe("Administrator Roles", () => {
    it("displays the backend permission matrix", async () => {
        render(<AdminRolesPage />);

        expect(
            await screen.findByRole("table", {
                name: "Permission matrix"
            })
        ).toBeInTheDocument();

        expect(
            screen.getAllByText("MANAGE_USERS").length
        ).toBeGreaterThan(0);
    });

    it("does not offer a custom role editor", async () => {
        render(<AdminRolesPage />);

        await screen.findByRole("table", {
            name: "Permission matrix"
        });

        expect(
            screen.queryByRole("button", {
                name: "Create role"
            })
        ).not.toBeInTheDocument();

        expect(
            screen.queryByRole("button", {
                name: "Edit role"
            })
        ).not.toBeInTheDocument();
    });
});

describe("Administrator Relationship Management", () => {
    it("displays advisor and specialist identities", async () => {
        render(<AdminAssignmentsPage />);

        expect(
            await screen.findByText("Test Advisor")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Test Specialist")
        ).toBeInTheDocument();
    });

    it("revokes a relationship after confirmation", async () => {
        vi.mocked(adminApi.revokeAssignment)
            .mockResolvedValue({
                success: true,
                data: {
                    ...relationship,
                    status: "REVOKED"
                }
            });

        render(<AdminAssignmentsPage />);

        const user = userEvent.setup();

        await user.click(
            await screen.findByRole("button", {
                name: "Revoke"
            })
        );

        expect(adminApi.revokeAssignment)
            .not.toHaveBeenCalled();

        await user.click(
            within(screen.getByRole("dialog"))
                .getByRole("button", {
                    name: "Revoke relationship"
                })
        );

        await waitFor(() => {
            expect(adminApi.revokeAssignment)
                .toHaveBeenCalledWith(
                    relationship._id
                );
        });
    });
});