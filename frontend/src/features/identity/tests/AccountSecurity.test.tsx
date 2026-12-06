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

import AccountPage from "../pages/AccountPage";
import SecurityPage from "../pages/SecurityPage";

import { identityApi } from "../api/identityApi";

import ApiError from "@/api/ApiError";

const mocks = vi.hoisted(() => ({
    user: {
        id: "507f1f77bcf86cd799439011",
        name: "Test Specialist",
        email: "specialist@example.com",
        role: "MARKETING_SPECIALIST",
        isActive: true,
        createdAt: "2026-12-01T12:00:00.000Z",
        updatedAt: "2026-12-01T12:00:00.000Z"
    },
    refreshUser: vi.fn(),
    logout: vi.fn(),
    replace: vi.fn(),
    success: vi.fn()
}));

vi.mock("@/auth/AuthContext", () => ({
    useAuth: () => ({
        user: mocks.user,
        refreshUser: mocks.refreshUser,
        logout: mocks.logout
    })
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({
        replace: mocks.replace
    })
}));

vi.mock("../api/identityApi", () => ({
    identityApi: {
        updateAccount: vi.fn(),
        changePassword: vi.fn()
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

beforeEach(() => {
    vi.resetAllMocks();

    mocks.refreshUser.mockResolvedValue(undefined);
});

describe("My Account", () => {
    it("displays the current account information", () => {
        render(<AccountPage />);

        expect(
            screen.getByRole("textbox", {
                name: "Full name"
            })
        ).toHaveValue("Test Specialist");

        expect(
            screen.getByRole("textbox", {
                name: "Email address"
            })
        ).toHaveValue("specialist@example.com");

        expect(
            screen.getByRole("button", {
                name: "Save changes"
            })
        ).toBeDisabled();
    });

    it("requires the current password when changing email", async () => {
        render(<AccountPage />);

        const user = userEvent.setup();

        const email = screen.getByRole("textbox", {
            name: "Email address"
        });

        await user.clear(email);
        await user.type(email, "updated@example.com");

        await user.click(
            screen.getByRole("button", {
                name: "Save changes"
            })
        );

        expect(
            screen.getByText("Current password is required.")
        ).toBeInTheDocument();

        expect(identityApi.updateAccount)
            .not.toHaveBeenCalled();
    });

    it("restores the original values when cancelled", async () => {
        render(<AccountPage />);

        const user = userEvent.setup();

        const name = screen.getByRole("textbox", {
            name: "Full name"
        });

        await user.clear(name);
        await user.type(name, "Changed Name");

        await user.click(
            screen.getByRole("button", {
                name: "Cancel"
            })
        );

        expect(name).toHaveValue("Test Specialist");

        expect(identityApi.updateAccount)
            .not.toHaveBeenCalled();
    });

    it("updates the account and refreshes authentication context", async () => {
        vi.mocked(identityApi.updateAccount)
            .mockResolvedValue({
                success: true,
                data: {
                    user: {
                        ...mocks.user,
                        role: "MARKETING_SPECIALIST",
                        name: "Updated Specialist"
                    },
                    advisorId: null
                }
            });

        render(<AccountPage />);

        const user = userEvent.setup();

        const name = screen.getByRole("textbox", {
            name: "Full name"
        });

        await user.clear(name);
        await user.type(name, "Updated Specialist");

        await user.click(
            screen.getByRole("button", {
                name: "Save changes"
            })
        );

        await waitFor(() => {
            expect(identityApi.updateAccount)
                .toHaveBeenCalledWith({
                    name: "Updated Specialist"
                });

            expect(mocks.refreshUser)
                .toHaveBeenCalledOnce();
        });
    });

    it("displays server validation errors", async () => {
        vi.mocked(identityApi.updateAccount)
            .mockRejectedValue(
                new ApiError(
                    "Current password is incorrect.",
                    401,
                    "INVALID_CREDENTIALS"
                )
            );

        render(<AccountPage />);

        const user = userEvent.setup();

        const email = screen.getByRole("textbox", {
            name: "Email address"
        });

        await user.clear(email);
        await user.type(email, "updated@example.com");

        await user.type(
            screen.getByLabelText(/^Current password/),
            "WrongPassword!"
        );

        await user.click(
            screen.getByRole("button", {
                name: "Save changes"
            })
        );

        expect(
            await screen.findByText(
                "Current password is incorrect."
            )
        ).toBeInTheDocument();

        expect(mocks.logout)
            .not.toHaveBeenCalled();
    });
});

async function fillPasswordForm(
    confirmation = "NewPassword123!"
) {
    const user = userEvent.setup();

    await user.type(
        screen.getByLabelText(/^Current password/),
        "Password123!"
    );

    await user.type(
        screen.getByLabelText(/^New password/),
        "NewPassword123!"
    );

    await user.type(
        screen.getByLabelText(/^Confirm new password/),
        confirmation
    );

    await user.click(
        screen.getByRole("button", {
            name: "Change password"
        })
    );

    return user;
}

describe("Security Settings", () => {
    it("rejects mismatched passwords", async () => {
        render(<SecurityPage />);

        await fillPasswordForm("DifferentPassword123!");

        expect(
            screen.getByText("Passwords do not match.")
        ).toBeInTheDocument();

        expect(identityApi.changePassword)
            .not.toHaveBeenCalled();
    });

    it("requires confirmation before changing the password", async () => {
        render(<SecurityPage />);

        await fillPasswordForm();

        expect(
            screen.getByRole("dialog", {
                name: "Change your password?"
            })
        ).toBeInTheDocument();

        expect(identityApi.changePassword)
            .not.toHaveBeenCalled();
    });

    it("does not change the password when confirmation is cancelled", async () => {
        render(<SecurityPage />);

        const user = await fillPasswordForm();

        const dialog = screen.getByRole("dialog");

        await user.click(
            within(dialog).getByRole("button", {
                name: "Cancel"
            })
        );

        expect(identityApi.changePassword)
            .not.toHaveBeenCalled();

        expect(mocks.logout)
            .not.toHaveBeenCalled();
    });

    it("clears authentication after a successful password change", async () => {
        vi.mocked(identityApi.changePassword)
            .mockResolvedValue({
                success: true,
                data: {
                    message: "Password changed successfully."
                }
            });

        render(<SecurityPage />);

        const user = await fillPasswordForm();

        await user.click(
            within(screen.getByRole("dialog"))
                .getByRole("button", {
                    name: "Change password"
                })
        );

        await waitFor(() => {
            expect(identityApi.changePassword)
                .toHaveBeenCalledWith({
                    currentPassword: "Password123!",
                    newPassword: "NewPassword123!"
                });

            expect(mocks.logout)
                .toHaveBeenCalledOnce();

            expect(mocks.replace)
                .toHaveBeenCalledWith(
                    "/login?passwordChanged=true"
                );
        });
    });

    it("preserves the session when the password change fails", async () => {
        vi.mocked(identityApi.changePassword)
            .mockRejectedValue(
                new ApiError(
                    "Current password is incorrect.",
                    401,
                    "INVALID_CREDENTIALS"
                )
            );

        render(<SecurityPage />);

        const user = await fillPasswordForm();

        await user.click(
            within(screen.getByRole("dialog"))
                .getByRole("button", {
                    name: "Change password"
                })
        );

        expect(
            await screen.findByText(
                "Current password is incorrect."
            )
        ).toBeInTheDocument();

        expect(mocks.logout)
            .not.toHaveBeenCalled();
    });
});