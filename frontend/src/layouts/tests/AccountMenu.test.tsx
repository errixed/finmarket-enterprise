import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    render,
    screen
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import AccountMenu from "../AccountMenu";

import { useAuth } from "@/auth/AuthContext";

import {
    ROLES,
    type Role
} from "@/types/auth";

const { replace, logout } = vi.hoisted(() => ({
    replace: vi.fn(),
    logout: vi.fn()
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({
        replace
    }),
    usePathname: () => "/dashboard"
}));

vi.mock("@/auth/AuthContext", () => ({
    useAuth: vi.fn()
}));

function mockAuth(role: Role) {
    vi.mocked(useAuth).mockReturnValue({
        status: "authenticated",
        user: {
            id: "507f1f77bcf86cd799439011",
            name: "Development User",
            email: "user@example.com",
            role,
            isActive: true,
            createdAt: "2026-12-01T00:00:00Z",
            updatedAt: "2026-12-01T00:00:00Z"
        },
        role,
        advisorId: role === ROLES.ADVISOR
            ? "507f1f77bcf86cd799439012"
            : null,
        permissions: [],
        isAuthenticated: true,
        login: vi.fn(),
        logout,
        refreshUser: vi.fn(),
        hasRole: (...roles: Role[]) =>
            roles.includes(role),
        hasPermission: () => false
    });
}

beforeEach(() => {
    vi.clearAllMocks();
});

describe("AccountMenu", () => {
    it("opens the account options", async () => {
        mockAuth(ROLES.ADVISOR);

        const user = userEvent.setup();

        render(<AccountMenu />);

        const trigger = screen.getByRole("button", {
            name: "Account options"
        });

        await user.click(trigger);

        expect(trigger).toHaveAttribute(
            "aria-expanded",
            "true"
        );

        expect(
            screen.getByRole("link", {
                name: "My Account"
            })
        ).toBeInTheDocument();
    });

    it("displays advisor profile for advisors", async () => {
        mockAuth(ROLES.ADVISOR);

        const user = userEvent.setup();

        render(<AccountMenu />);

        await user.click(
            screen.getByRole("button", {
                name: "Account options"
            })
        );

        expect(
            screen.getByRole("link", {
                name: "Advisor Profile"
            })
        ).toBeInTheDocument();
    });

    it("hides advisor profile from administrators", async () => {
        mockAuth(ROLES.ADMIN);

        const user = userEvent.setup();

        render(<AccountMenu />);

        await user.click(
            screen.getByRole("button", {
                name: "Account options"
            })
        );

        expect(
            screen.queryByRole("link", {
                name: "Advisor Profile"
            })
        ).not.toBeInTheDocument();
    });

    it("closes when Escape is pressed", async () => {
        mockAuth(ROLES.ADVISOR);

        const user = userEvent.setup();

        render(<AccountMenu />);

        const trigger = screen.getByRole("button", {
            name: "Account options"
        });

        await user.click(trigger);
        await user.keyboard("{Escape}");

        expect(trigger).toHaveAttribute(
            "aria-expanded",
            "false"
        );

        expect(trigger).toHaveFocus();
    });

    it("closes when clicking outside", async () => {
        mockAuth(ROLES.ADVISOR);

        const user = userEvent.setup();

        render(
            <>
                <AccountMenu />
                <button type="button">Outside</button>
            </>
        );

        await user.click(
            screen.getByRole("button", {
                name: "Account options"
            })
        );

        await user.click(
            screen.getByRole("button", {
                name: "Outside"
            })
        );

        expect(
            screen.queryByRole("link", {
                name: "My Account"
            })
        ).not.toBeInTheDocument();
    });

    it("logs out and redirects to login", async () => {
        mockAuth(ROLES.ADMIN);

        const user = userEvent.setup();

        render(<AccountMenu />);

        await user.click(
            screen.getByRole("button", {
                name: "Account options"
            })
        );

        await user.click(
            screen.getByRole("button", {
                name: "Sign out"
            })
        );

        expect(logout).toHaveBeenCalledOnce();

        expect(replace).toHaveBeenCalledWith(
            "/login"
        );
    });
});