import {
    describe,
    it,
    expect,
    vi
} from "vitest";

import {
    render,
    screen,
    fireEvent,
    waitFor
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import Modal from "../Modal";
import ConfirmDialog from "../ConfirmDialog";

import ApiError from "@/api/ApiError";

describe("Modal", () => {
    it("opens and displays content", () => {
        render(
            <Modal
                open
                title="Record details"
                onClose={vi.fn()}
            >
                <p>Record information</p>
            </Modal>
        );

        expect(
            screen.getByRole("dialog", {
                name: "Record details"
            })
        ).toBeInTheDocument();

        expect(
            screen.getByText("Record information")
        ).toBeInTheDocument();
    });

    it("requests closing through the close button", async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();

        render(
            <Modal
                open
                title="Details"
                onClose={onClose}
            >
                Content
            </Modal>
        );

        await user.click(
            screen.getByRole("button", {
                name: "Close dialog"
            })
        );

        expect(onClose).toHaveBeenCalledOnce();
    });

    it("handles the Escape cancellation event", () => {
        const onClose = vi.fn();

        render(
            <Modal
                open
                title="Details"
                onClose={onClose}
            >
                Content
            </Modal>
        );

        fireEvent(
            screen.getByRole("dialog"),
            new Event("cancel", {
                cancelable: true
            })
        );

        expect(onClose).toHaveBeenCalledOnce();
    });

    it("disables closing during a pending operation", () => {
        const onClose = vi.fn();

        render(
            <Modal
                open
                title="Details"
                onClose={onClose}
                closeDisabled
            >
                Content
            </Modal>
        );

        expect(
            screen.getByRole("button", {
                name: "Close dialog"
            })
        ).toBeDisabled();

        fireEvent(
            screen.getByRole("dialog"),
            new Event("cancel", {
                cancelable: true
            })
        );

        expect(onClose).not.toHaveBeenCalled();
    });
});

describe("ConfirmDialog", () => {
    it("does not confirm when cancelled", async () => {
        const user = userEvent.setup();
        const onConfirm = vi.fn();
        const onClose = vi.fn();

        render(
            <ConfirmDialog
                open
                title="Delete record"
                description="Confirm deletion."
                onConfirm={onConfirm}
                onClose={onClose}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Cancel"
            })
        );

        expect(onClose).toHaveBeenCalledOnce();

        expect(onConfirm).not.toHaveBeenCalled();
    });

    it("confirms and closes after success", async () => {
        const user = userEvent.setup();
        const onConfirm =
            vi.fn().mockResolvedValue(undefined);

        const onClose = vi.fn();

        render(
            <ConfirmDialog
                open
                title="Delete record"
                description="Confirm deletion."
                onConfirm={onConfirm}
                onClose={onClose}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Confirm"
            })
        );

        await waitFor(() => {
            expect(onConfirm).toHaveBeenCalledOnce();
            expect(onClose).toHaveBeenCalledOnce();
        });
    });

    it("displays failures without closing", async () => {
        const user = userEvent.setup();

        const onConfirm = vi.fn().mockRejectedValue(
            new ApiError(
                "Record cannot be removed.",
                409,
                "RECORD_IN_USE"
            )
        );

        const onClose = vi.fn();

        render(
            <ConfirmDialog
                open
                title="Delete record"
                description="Confirm deletion."
                onConfirm={onConfirm}
                onClose={onClose}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Confirm"
            })
        );

        expect(
            await screen.findByText(
                "Record cannot be removed."
            )
        ).toBeInTheDocument();

        expect(onClose).not.toHaveBeenCalled();
    });

    it("prevents duplicate confirmation", async () => {
        const user = userEvent.setup();

        let finish!: () => void;

        const operation = new Promise<void>(
            resolve => {
                finish = resolve;
            }
        );

        const onConfirm = vi.fn(
            () => operation
        );

        const onClose = vi.fn();

        render(
            <ConfirmDialog
                open
                title="Delete record"
                description="Confirm deletion."
                onConfirm={onConfirm}
                onClose={onClose}
            />
        );

        const confirm =
            screen.getByRole("button", {
                name: "Confirm"
            });

        await user.click(confirm);

        expect(confirm).toBeDisabled();

        expect(
            screen.getByRole("button", {
                name: "Cancel"
            })
        ).toBeDisabled();

        await user.click(confirm);

        expect(onConfirm).toHaveBeenCalledOnce();

        finish();

        await waitFor(() => {
            expect(onClose).toHaveBeenCalledOnce();
        });
    });
});