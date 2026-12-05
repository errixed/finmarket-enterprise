import {
    describe,
    it,
    expect,
    vi
} from "vitest";

import {
    render,
    screen
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import StatusBadge from "../StatusBadge";
import LoadingState from "../LoadingState";
import EmptyState from "../EmptyState";
import ErrorState from "../ErrorState";
import Alert from "../Alert";

describe("Shared feedback components", () => {
    it("renders readable status labels", () => {
        render(
            <StatusBadge status="IN_PROGRESS" />
        );

        expect(
            screen.getByText("In Progress")
        ).toBeInTheDocument();
    });

    it("supports custom status labels", () => {
        render(
            <StatusBadge
                status="ACTIVE"
                label="Account enabled"
            />
        );

        expect(
            screen.getByText("Account enabled")
        ).toBeInTheDocument();
    });

    it("renders accessible loading feedback", () => {
        render(
            <LoadingState message="Loading campaigns..." />
        );

        expect(
            screen.getByRole("status")
        ).toHaveTextContent(
            "Loading campaigns..."
        );
    });

    it("renders empty state actions", () => {
        render(
            <EmptyState
                title="No campaigns"
                action={<button>Create campaign</button>}
            />
        );

        expect(
            screen.getByText("No campaigns")
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: "Create campaign"
            })
        ).toBeInTheDocument();
    });

    it("supports retrying failed requests", async () => {
        const user = userEvent.setup();
        const onRetry = vi.fn();

        render(
            <ErrorState
                message="Unable to retrieve records."
                onRetry={onRetry}
            />
        );

        expect(
            screen.getByRole("alert")
        ).toHaveTextContent(
            "Unable to retrieve records."
        );

        await user.click(
            screen.getByRole("button", {
                name: "Try again"
            })
        );

        expect(onRetry).toHaveBeenCalledOnce();
    });

    it("supports dismissible alerts", async () => {
        const user = userEvent.setup();
        const onDismiss = vi.fn();

        render(
            <Alert
                variant="error"
                onDismiss={onDismiss}
            >
                Invalid request.
            </Alert>
        );

        expect(
            screen.getByRole("alert")
        ).toHaveTextContent("Invalid request.");

        await user.click(
            screen.getByRole("button", {
                name: "Dismiss notification"
            })
        );

        expect(onDismiss).toHaveBeenCalledOnce();
    });
});