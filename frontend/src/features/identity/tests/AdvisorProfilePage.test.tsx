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

import AdvisorProfilePage from "../pages/AdvisorProfilePage";

import { identityApi } from "../api/identityApi";

import type { AdvisorProfile } from "@/types/auth";

import ApiError from "@/api/ApiError";

const mocks = vi.hoisted(() => ({
    success: vi.fn()
}));

vi.mock("../api/identityApi", () => ({
    identityApi: {
        getOwnAdvisorProfile: vi.fn(),
        updateAdvisorProfile: vi.fn()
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

const profile: AdvisorProfile = {
    id: "507f1f77bcf86cd799439011",
    userId: "507f1f77bcf86cd799439012",
    name: "Test Advisor",
    specialties: ["Retirement Planning"],
    consultationTypes: ["ONLINE"],
    bio: "Private advisor profile",
    isPublic: false,
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z"
};

beforeEach(() => {
    vi.resetAllMocks();

    vi.mocked(identityApi.getOwnAdvisorProfile)
        .mockResolvedValue({
            success: true,
            data: profile
        });
});

describe("Advisor Profile", () => {
    it("displays the authenticated advisor's private profile", async () => {
        render(<AdvisorProfilePage />);

        expect(
            await screen.findByRole("textbox", {
                name: "Specialties"
            })
        ).toHaveValue("Retirement Planning");

        expect(
            screen.getByRole("textbox", {
                name: "Biography"
            })
        ).toHaveValue("Private advisor profile");

        expect(
            screen.queryByRole("link", {
                name: "View public profile"
            })
        ).not.toBeInTheDocument();
    });

    it("disables saving when no changes have been made", async () => {
        render(<AdvisorProfilePage />);

        expect(
            await screen.findByRole("button", {
                name: "Save profile"
            })
        ).toBeDisabled();
    });

    it("saves edited professional information", async () => {
        vi.mocked(identityApi.updateAdvisorProfile)
            .mockResolvedValue({
                success: true,
                data: {
                    ...profile,
                    bio: "Updated biography"
                }
            });

        render(<AdvisorProfilePage />);

        const user = userEvent.setup();

        const biography =
            await screen.findByRole("textbox", {
                name: "Biography"
            });

        await user.clear(biography);
        await user.type(biography, "Updated biography");

        await user.click(
            screen.getByRole("button", {
                name: "Save profile"
            })
        );

        await waitFor(() => {
            expect(identityApi.updateAdvisorProfile)
                .toHaveBeenCalledWith(
                    profile.id,
                    {
                        specialties: ["Retirement Planning"],
                        consultationTypes: ["ONLINE"],
                        bio: "Updated biography",
                        isPublic: false
                    }
                );
        });
    });

    it("allows the advisor to publish their profile", async () => {
        vi.mocked(identityApi.updateAdvisorProfile)
            .mockResolvedValue({
                success: true,
                data: {
                    ...profile,
                    isPublic: true
                }
            });

        render(<AdvisorProfilePage />);

        const user = userEvent.setup();

        await user.click(
            await screen.findByRole("checkbox", {
                name: "Display my profile in the public advisor directory"
            })
        );

        await user.click(
            screen.getByRole("button", {
                name: "Save profile"
            })
        );

        expect(
            await screen.findByRole("link", {
                name: "View public profile"
            })
        ).toHaveAttribute(
            "href",
            `/advisors/${profile.id}`
        );
    });

    it("displays profile retrieval errors", async () => {
        vi.mocked(identityApi.getOwnAdvisorProfile)
            .mockRejectedValue(
                new ApiError(
                    "Advisor profile unavailable.",
                    404,
                    "NOT_FOUND"
                )
            );

        render(<AdvisorProfilePage />);

        expect(
            await screen.findByText(
                "Advisor profile unavailable."
            )
        ).toBeInTheDocument();
    });
});