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

import AdvisorDirectoryPage from "../pages/AdvisorDirectoryPage";

import { identityApi } from "../api/identityApi";

import ApiError from "@/api/ApiError";

import type { AdvisorProfile } from "@/types/auth";

vi.mock("../api/identityApi", () => ({
    identityApi: {
        listAdvisors: vi.fn()
    }
}));

const advisors: AdvisorProfile[] = [
    {
        id: "507f1f77bcf86cd799439011",
        userId: "507f1f77bcf86cd799439012",
        name: "James Wilson",
        specialties: ["Retirement Planning"],
        consultationTypes: ["ONLINE"],
        bio: "Retirement planning advisor.",
        isPublic: true,
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z"
    },
    {
        id: "507f1f77bcf86cd799439013",
        userId: "507f1f77bcf86cd799439014",
        name: "Sarah Mitchell",
        specialties: ["Wealth Management"],
        consultationTypes: ["IN_PERSON"],
        bio: "Wealth management advisor.",
        isPublic: true,
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z"
    }
];

beforeEach(() => {
    vi.resetAllMocks();
});

function mockDirectory() {
    vi.mocked(identityApi.listAdvisors)
        .mockResolvedValue({
            success: true,
            count: advisors.length,
            data: advisors
        });
}

describe("AdvisorDirectoryPage", () => {
    it("loads and displays public advisors", async () => {
        mockDirectory();

        render(<AdvisorDirectoryPage />);

        expect(
            await screen.findByText("James Wilson")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Sarah Mitchell")
        ).toBeInTheDocument();
    });

    it("filters advisors by name", async () => {
        mockDirectory();

        const user = userEvent.setup();

        render(<AdvisorDirectoryPage />);

        await screen.findByText("James Wilson");

        await user.type(
            screen.getByLabelText("Search advisors"),
            "Sarah"
        );

        expect(
            screen.getByText("Sarah Mitchell")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("James Wilson")
        ).not.toBeInTheDocument();
    });

    it("filters advisors by specialty", async () => {
        mockDirectory();

        const user = userEvent.setup();

        render(<AdvisorDirectoryPage />);

        await screen.findByText("James Wilson");

        await user.type(
            screen.getByLabelText("Search advisors"),
            "Retirement"
        );

        expect(
            screen.getByText("James Wilson")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Sarah Mitchell")
        ).not.toBeInTheDocument();
    });

    it("displays an empty state", async () => {
        vi.mocked(identityApi.listAdvisors)
            .mockResolvedValue({
                success: true,
                count: 0,
                data: []
            });

        render(<AdvisorDirectoryPage />);

        expect(
            await screen.findByText("No advisors found")
        ).toBeInTheDocument();
    });

    it("displays API errors", async () => {
        vi.mocked(identityApi.listAdvisors)
            .mockRejectedValue(
                new ApiError(
                    "Service unavailable.",
                    503,
                    "UNAVAILABLE"
                )
            );

        render(<AdvisorDirectoryPage />);

        expect(
            await screen.findByText("Service unavailable.")
        ).toBeInTheDocument();
    });

    it("supports retrying failed requests", async () => {
        vi.mocked(identityApi.listAdvisors)
            .mockRejectedValueOnce(
                new ApiError(
                    "Service unavailable.",
                    503,
                    "UNAVAILABLE"
                )
            )
            .mockResolvedValueOnce({
                success: true,
                data: advisors
            });

        const user = userEvent.setup();

        render(<AdvisorDirectoryPage />);

        await user.click(
            await screen.findByRole("button", {
                name: "Try again"
            })
        );

        expect(
            await screen.findByText("James Wilson")
        ).toBeInTheDocument();
    });

    it("provides valid advisor detail links", async () => {
        mockDirectory();

        render(<AdvisorDirectoryPage />);

        const links = await screen.findAllByRole(
            "link",
            {
                name: "View profile"
            }
        );

        expect(links[0]).toHaveAttribute(
            "href",
            `/advisors/${advisors[0].id}`
        );
    });
});