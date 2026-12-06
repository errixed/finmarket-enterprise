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

import RegisterPage from "../pages/RegisterPage";

import { identityApi } from "../api/identityApi";

import ApiError from "@/api/ApiError";

const mocks = vi.hoisted(() => ({
    replace: vi.fn(),
    success: vi.fn()
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({
        replace: mocks.replace
    })
}));

vi.mock("../api/identityApi", () => ({
    identityApi: {
        register: vi.fn()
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

async function fillRegistration(
    password = "Password123!",
    confirmation = password
) {
    const user = userEvent.setup();

    await user.type(
        screen.getByRole("textbox", {
            name: "Full name"
        }),
        "Test User"
    );

    await user.type(
        screen.getByRole("textbox", {
            name: "Email address"
        }),
        "test@example.com"
    );

    await user.type(
        screen.getByLabelText(/^Password/),
        password
    );

    await user.type(
        screen.getByLabelText(/^Confirm password/),
        confirmation
    );

    return user;
}

beforeEach(() => {
    vi.clearAllMocks();
});

describe("Registration page", () => {
    it("only offers public registration roles", () => {
        render(<RegisterPage />);

        expect(
            screen.getByRole("option", {
                name: "Financial Advisor"
            })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("option", {
                name: "Marketing Specialist"
            })
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("option", {
                name: "Administrator"
            })
        ).not.toBeInTheDocument();
    });

    it("displays advisor profile fields for advisors", () => {
        render(<RegisterPage />);

        expect(
            screen.getByRole("textbox", {
                name: "Specialties"
            })
        ).toBeInTheDocument();
    });

    it("hides advisor fields for specialists", async () => {
        render(<RegisterPage />);

        const user = userEvent.setup();

        await user.selectOptions(
            screen.getByRole("combobox", {
                name: "Account type"
            }),
            "MARKETING_SPECIALIST"
        );

        expect(
            screen.queryByRole("textbox", {
                name: "Specialties"
            })
        ).not.toBeInTheDocument();
    });

    it("rejects mismatched passwords", async () => {
        render(<RegisterPage />);

        const user = await fillRegistration(
            "Password123!",
            "Different123!"
        );

        await user.click(
            screen.getByRole("button", {
                name: "Create account"
            })
        );

        expect(
            screen.getByText("Passwords do not match.")
        ).toBeInTheDocument();

        expect(
            identityApi.register
        ).not.toHaveBeenCalled();
    });

    it("registers an advisor and redirects to login", async () => {
        vi.mocked(identityApi.register)
            .mockResolvedValue({
                success: true,
                data: {
                    user: {
                        id: "test-user",
                        name: "Test User",
                        email: "test@example.com",
                        role: "ADVISOR",
                        isActive: true,
                        createdAt: "",
                        updatedAt: ""
                    },
                    advisorProfile: null
                }
            });

        render(<RegisterPage />);

        const user = await fillRegistration();

        await user.click(
            screen.getByRole("button", {
                name: "Create account"
            })
        );

        await waitFor(() => {
            expect(
                identityApi.register
            ).toHaveBeenCalledWith({
                name: "Test User",
                email: "test@example.com",
                password: "Password123!",
                role: "ADVISOR",
                profile: {
                    specialties: [],
                    consultationTypes: [],
                    bio: "",
                    isPublic: false
                }
            });

            expect(mocks.replace)
                .toHaveBeenCalledWith("/login");
        });
    });

    it("registers a specialist without advisor profile data", async () => {
        vi.mocked(identityApi.register)
            .mockResolvedValue({
                success: true,
                data: {
                    user: {
                        id: "test-user",
                        name: "Test User",
                        email: "test@example.com",
                        role: "MARKETING_SPECIALIST",
                        isActive: true,
                        createdAt: "",
                        updatedAt: ""
                    },
                    advisorProfile: null
                }
            });

        render(<RegisterPage />);

        const user = await fillRegistration();

        await user.selectOptions(
            screen.getByRole("combobox", {
                name: "Account type"
            }),
            "MARKETING_SPECIALIST"
        );

        await user.click(
            screen.getByRole("button", {
                name: "Create account"
            })
        );

        await waitFor(() => {
            expect(
                identityApi.register
            ).toHaveBeenCalledWith({
                name: "Test User",
                email: "test@example.com",
                password: "Password123!",
                role: "MARKETING_SPECIALIST"
            });
        });
    });

    it("displays duplicate email errors", async () => {
        vi.mocked(identityApi.register)
            .mockRejectedValue(
                new ApiError(
                    "Email already registered.",
                    409,
                    "DUPLICATE_EMAIL"
                )
            );

        render(<RegisterPage />);

        const user = await fillRegistration();

        await user.click(
            screen.getByRole("button", {
                name: "Create account"
            })
        );

        expect(
            await screen.findByText(
                "Email already registered."
            )
        ).toBeInTheDocument();

        expect(mocks.replace)
            .not.toHaveBeenCalled();
    });
});