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
    waitFor
} from "@testing-library/react";

import ProtectedRoute from "../ProtectedRoute";

import { useAuth } from "../AuthContext";

import {
    ROLES,
    type Role,
    type AuthStatus
} from "@/types/auth";

const navigation = vi.hoisted(() => ({
    replace: vi.fn(),
    pathname: "/dashboard"
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({
        replace: navigation.replace
    }),
    usePathname: () => navigation.pathname
}));

vi.mock("../AuthContext", () => ({
    useAuth: vi.fn()
}));

function mockAuthentication(
    status: AuthStatus,
    role: Role | null = null
) {
    vi.mocked(useAuth).mockReturnValue({
        status,
        role,
        user: null,
        advisorId: null,
        permissions: [],
        isAuthenticated:
            status === "authenticated",
        login: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
        hasRole: (...roles: Role[]) =>
            role !== null && roles.includes(role),
        hasPermission: () => false
    });
}

function renderProtectedContent() {
    return render(
        <ProtectedRoute>
            <p>Protected workspace content</p>
        </ProtectedRoute>
    );
}

beforeEach(() => {
    vi.clearAllMocks();

    navigation.pathname = "/dashboard";
});

describe("ProtectedRoute", () => {
    it("waits while authentication is loading", () => {
        mockAuthentication("loading");

        renderProtectedContent();

        expect(
            screen.queryByText(
                "Protected workspace content"
            )
        ).not.toBeInTheDocument();

        expect(
            navigation.replace
        ).not.toHaveBeenCalled();
    });

    it("redirects anonymous users to login", async () => {
        mockAuthentication("unauthenticated");

        renderProtectedContent();

        await waitFor(() => {
            expect(
                navigation.replace
            ).toHaveBeenCalledWith(
                "/login?next=%2Fdashboard"
            );
        });

        expect(
            screen.queryByText(
                "Protected workspace content"
            )
        ).not.toBeInTheDocument();
    });

    it("renders content for authenticated users", () => {
        mockAuthentication(
            "authenticated",
            ROLES.ADVISOR
        );

        renderProtectedContent();

        expect(
            screen.getByText(
                "Protected workspace content"
            )
        ).toBeInTheDocument();

        expect(
            navigation.replace
        ).not.toHaveBeenCalled();
    });

    it("prevents specialists from viewing private leads", async () => {
        navigation.pathname = "/leads";

        mockAuthentication(
            "authenticated",
            ROLES.MARKETING_SPECIALIST
        );

        renderProtectedContent();

        await waitFor(() => {
            expect(
                navigation.replace
            ).toHaveBeenCalledWith(
                "/unauthorized"
            );
        });

        expect(
            screen.queryByText(
                "Protected workspace content"
            )
        ).not.toBeInTheDocument();
    });

    it("prevents administrators from entering delivery creation", async () => {
        navigation.pathname = "/deliveries/create";

        mockAuthentication(
            "authenticated",
            ROLES.ADMIN
        );

        renderProtectedContent();

        await waitFor(() => {
            expect(
                navigation.replace
            ).toHaveBeenCalledWith(
                "/unauthorized"
            );
        });

        expect(
            screen.queryByText(
                "Protected workspace content"
            )
        ).not.toBeInTheDocument();
    });

    it("allows administrators to review users", () => {
        navigation.pathname = "/admin/users";

        mockAuthentication(
            "authenticated",
            ROLES.ADMIN
        );

        renderProtectedContent();

        expect(
            screen.getByText(
                "Protected workspace content"
            )
        ).toBeInTheDocument();
    });

    it("allows advisors to manage their leads", () => {
        navigation.pathname = "/leads";

        mockAuthentication(
            "authenticated",
            ROLES.ADVISOR
        );

        renderProtectedContent();

        expect(
            screen.getByText(
                "Protected workspace content"
            )
        ).toBeInTheDocument();
    });

    it("prevents advisors from entering administration", async () => {
        navigation.pathname = "/admin/users";

        mockAuthentication(
            "authenticated",
            ROLES.ADVISOR
        );

        renderProtectedContent();

        await waitFor(() => {
            expect(
                navigation.replace
            ).toHaveBeenCalledWith(
                "/unauthorized"
            );
        });

        expect(
            screen.queryByText(
                "Protected workspace content"
            )
        ).not.toBeInTheDocument();
    });
});