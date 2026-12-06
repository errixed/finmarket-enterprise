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

import CollaborationPage from "../pages/CollaborationPage";
import InvitationsPage from "../pages/InvitationsPage";

import { collaborationApi } from "../api/collaborationApi";

import type { Relationship } from "../types/identity";

import ApiError from "@/api/ApiError";

const mocks = vi.hoisted(() => ({
    success: vi.fn()
}));

vi.mock("../api/collaborationApi", () => ({
    collaborationApi: {
        listRelationships: vi.fn(),
        invite: vi.fn(),
        accept: vi.fn(),
        decline: vi.fn(),
        revoke: vi.fn()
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

const relationship: Relationship = {
    _id: "507f1f77bcf86cd799439011",
    advisorId: {
        _id: "507f1f77bcf86cd799439012",
        userId: {
            _id: "507f1f77bcf86cd799439013",
            name: "Test Advisor"
        }
    },
    specialistUserId: {
        _id: "507f1f77bcf86cd799439014",
        name: "Test Specialist",
        email: "specialist@example.com",
        role: "MARKETING_SPECIALIST"
    },
    status: "PENDING",
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z"
};

beforeEach(() => {
    vi.resetAllMocks();

    vi.mocked(collaborationApi.listRelationships)
        .mockResolvedValue({
            success: true,
            data: [relationship]
        });
});

describe("Advisor Collaboration", () => {
    it("rejects invalid specialist email addresses", async () => {
        render(<CollaborationPage />);

        const user = userEvent.setup();

        await user.type(
            screen.getByRole("textbox", {
                name: "Specialist email"
            }),
            "invalid-email"
        );

        await user.click(
            screen.getByRole("button", {
                name: "Send invitation"
            })
        );

        expect(
            screen.getByText("Enter a valid email address.")
        ).toBeInTheDocument();

        expect(collaborationApi.invite)
            .not.toHaveBeenCalled();
    });

    it("creates an invitation using a specialist email", async () => {
        vi.mocked(collaborationApi.invite)
            .mockResolvedValue({
                success: true,
                data: relationship
            });

        render(<CollaborationPage />);

        const user = userEvent.setup();

        await user.type(
            screen.getByRole("textbox", {
                name: "Specialist email"
            }),
            "specialist@example.com"
        );

        await user.click(
            screen.getByRole("button", {
                name: "Send invitation"
            })
        );

        await waitFor(() => {
            expect(collaborationApi.invite)
                .toHaveBeenCalledWith({
                    specialistEmail: "specialist@example.com"
                });

            expect(collaborationApi.listRelationships)
                .toHaveBeenCalledTimes(2);
        });
    });

    it("does not offer revocation for pending invitations", async () => {
        render(<CollaborationPage />);

        expect(
            await screen.findByText("Test Specialist")
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("button", {
                name: "Revoke"
            })
        ).not.toBeInTheDocument();
    });

    it("requires confirmation before revoking a relationship", async () => {
        vi.mocked(collaborationApi.listRelationships)
            .mockResolvedValue({
                success: true,
                data: [
                    {
                        ...relationship,
                        status: "ACCEPTED"
                    }
                ]
            });

        render(<CollaborationPage />);

        const user = userEvent.setup();

        await user.click(
            await screen.findByRole("button", {
                name: "Revoke"
            })
        );

        expect(
            screen.getByRole("dialog", {
                name: "Revoke relationship?"
            })
        ).toBeInTheDocument();

        expect(collaborationApi.revoke)
            .not.toHaveBeenCalled();
    });
});

describe("Specialist Invitations", () => {
    it("offers accept and decline for pending invitations", async () => {
        render(<InvitationsPage />);

        expect(
            await screen.findByRole("button", {
                name: "Accept"
            })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: "Decline"
            })
        ).toBeInTheDocument();
    });

    it("does not offer responses for revoked relationships", async () => {
        vi.mocked(collaborationApi.listRelationships)
            .mockResolvedValue({
                success: true,
                data: [
                    {
                        ...relationship,
                        status: "REVOKED"
                    }
                ]
            });

        render(<InvitationsPage />);

        expect(
            await screen.findByText("Test Advisor")
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("button", {
                name: "Accept"
            })
        ).not.toBeInTheDocument();

        expect(
            screen.queryByRole("button", {
                name: "Decline"
            })
        ).not.toBeInTheDocument();
    });

    it("accepts an invitation after confirmation", async () => {
        vi.mocked(collaborationApi.accept)
            .mockResolvedValue({
                success: true,
                data: {
                    ...relationship,
                    status: "ACCEPTED"
                }
            });

        render(<InvitationsPage />);

        const user = userEvent.setup();

        await user.click(
            await screen.findByRole("button", {
                name: "Accept"
            })
        );

        await user.click(
            within(screen.getByRole("dialog"))
                .getByRole("button", {
                    name: "Accept"
                })
        );

        await waitFor(() => {
            expect(collaborationApi.accept)
                .toHaveBeenCalledWith(relationship._id);
        });
    });

    it("declines an invitation after confirmation", async () => {
        vi.mocked(collaborationApi.decline)
            .mockResolvedValue({
                success: true,
                data: {
                    ...relationship,
                    status: "DECLINED"
                }
            });

        render(<InvitationsPage />);

        const user = userEvent.setup();

        await user.click(
            await screen.findByRole("button", {
                name: "Decline"
            })
        );

        await user.click(
            within(screen.getByRole("dialog"))
                .getByRole("button", {
                    name: "Decline"
                })
        );

        await waitFor(() => {
            expect(collaborationApi.decline)
                .toHaveBeenCalledWith(relationship._id);
        });
    });

    it("displays rejected invitation response errors", async () => {
        vi.mocked(collaborationApi.accept)
            .mockRejectedValue(
                new ApiError(
                    "Invitation is no longer pending.",
                    409,
                    "INVALID_ASSIGNMENT_STATE"
                )
            );

        render(<InvitationsPage />);

        const user = userEvent.setup();

        await user.click(
            await screen.findByRole("button", {
                name: "Accept"
            })
        );

        await user.click(
            within(screen.getByRole("dialog"))
                .getByRole("button", {
                    name: "Accept"
                })
        );

        expect(
            await screen.findByText(
                "Invitation is no longer pending."
            )
        ).toBeInTheDocument();
    });
});