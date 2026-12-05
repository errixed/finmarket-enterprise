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

import AdvisorDetailsPage from "../pages/AdvisorDetailsPage";

import { identityApi } from "../api/identityApi";

import ApiError from "@/api/ApiError";

import type { AdvisorProfile } from "@/types/auth";

vi.mock("../api/identityApi", () => ({
    identityApi: {
        getAdvisor: vi.fn()
    }
}));

const advisor: AdvisorProfile = {
    id: "507f1f77bcf86cd799439011",
    userId: "507f1f77bcf86cd799439012",
    name: "James Wilson",
    specialties: ["Retirement Planning"],
    consultationTypes: ["ONLINE"],
    bio: "Retirement planning advisor.",
    isPublic: true,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z"
};

beforeEach(() => {
    vi.resetAllMocks();
});

describe("AdvisorDetailsPage", () => {
    it("displays the advisor profile", async () => {
        vi.mocked(identityApi.getAdvisor)
            .mockResolvedValue({
                success: true,
                data: advisor
            });

        render(
            <AdvisorDetailsPage id={advisor.id} />
        );

        expect(
            await screen.findByText("James Wilson")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Retirement Planning")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Retirement planning advisor.")
        ).toBeInTheDocument();
    });

    it("rejects invalid identifiers before making requests", () => {
        render(
            <AdvisorDetailsPage id="invalid-id" />
        );

        expect(
            screen.getByText("Advisor not found")
        ).toBeInTheDocument();

        expect(
            identityApi.getAdvisor
        ).not.toHaveBeenCalled();
    });

    it("handles unavailable advisor profiles", async () => {
        vi.mocked(identityApi.getAdvisor)
            .mockRejectedValue(
                new ApiError(
                    "Advisor not found.",
                    404,
                    "NOT_FOUND"
                )
            );

        render(
            <AdvisorDetailsPage id={advisor.id} />
        );

        expect(
            await screen.findByText("Advisor not found")
        ).toBeInTheDocument();
    });

    it("displays unexpected API errors", async () => {
        vi.mocked(identityApi.getAdvisor)
            .mockRejectedValue(
                new ApiError(
                    "Service unavailable.",
                    503,
                    "UNAVAILABLE"
                )
            );

        render(
            <AdvisorDetailsPage id={advisor.id} />
        );

        expect(
            await screen.findByText("Service unavailable.")
        ).toBeInTheDocument();
    });

    it("provides a link to the advisor directory", () => {
        render(
            <AdvisorDetailsPage id="invalid-id" />
        );

        expect(
            screen.getByRole("link", {
                name: "Back to advisors"
            })
        ).toHaveAttribute("href", "/advisors");
    });
});