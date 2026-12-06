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

import userEvent from "@testing-library/user-event";

import LoginPage from "../pages/LoginPage";

import ApiError from "@/api/ApiError";

const mocks = vi.hoisted(() => ({
    login: vi.fn(),
    search: ""
}));

vi.mock("@/auth/AuthContext", () => ({
    useAuth: () => ({
        login: mocks.login,
        status: "unauthenticated"
    })
}));

vi.mock("next/navigation", () => ({
    useSearchParams: () =>
        new URLSearchParams(mocks.search)
}));

beforeEach(() => {
    vi.resetAllMocks();

    mocks.search = "";
});

describe("Login Page", () => {
    it("displays the password change confirmation", () => {
        mocks.search = "passwordChanged=true";

        render(<LoginPage />);

        expect(
            screen.getByText(
                /Password changed successfully/
            )
        ).toBeInTheDocument();
    });

    it("does not display password confirmation on normal login", () => {
        render(<LoginPage />);

        expect(
            screen.queryByText(
                /Password changed successfully/
            )
        ).not.toBeInTheDocument();
    });

    it("validates required credentials", async () => {
        render(<LoginPage />);

        const user = userEvent.setup();

        await user.click(
            screen.getByRole("button", {
                name: /^Sign in$/i
            })
        );

        expect(
            screen.getByText("Email is required.")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Password is required.")
        ).toBeInTheDocument();

        expect(mocks.login)
            .not.toHaveBeenCalled();
    });

    it("passes valid credentials to the authentication context", async () => {
        mocks.login.mockResolvedValue(undefined);

        render(<LoginPage />);

        const user = userEvent.setup();

        await user.type(
            screen.getByRole("textbox", {
                name: /email/i
            }),
            "advisor@example.com"
        );

        await user.type(
            screen.getByLabelText(/^Password/),
            "Password123!"
        );

        await user.click(
            screen.getByRole("button", {
                name: /^Sign in$/i
            })
        );

        await waitFor(() => {
            expect(mocks.login)
                .toHaveBeenCalledWith({
                    email: "advisor@example.com",
                    password: "Password123!"
                });
        });
    });

    it("displays invalid credentials returned by the backend", async () => {
        mocks.login.mockRejectedValue(
            new ApiError(
                "Invalid email or password.",
                401,
                "INVALID_CREDENTIALS"
            )
        );

        render(<LoginPage />);

        const user = userEvent.setup();

        await user.type(
            screen.getByRole("textbox", {
                name: /email/i
            }),
            "advisor@example.com"
        );

        await user.type(
            screen.getByLabelText(/^Password/),
            "WrongPassword!"
        );

        await user.click(
            screen.getByRole("button", {
                name: /^Sign in$/i
            })
        );

        expect(
            await screen.findByText(
                "Invalid email or password."
            )
        ).toBeInTheDocument();
    });
});