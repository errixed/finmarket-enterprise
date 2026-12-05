import {
    describe,
    it,
    expect,
    vi
} from "vitest";

import {
    act,
    render,
    screen,
    fireEvent
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import ToastProvider, {
    useToast
} from "../ToastProvider";

function TestComponent() {
    const toast = useToast();

    return (
        <>
            <button
                onClick={() => {
                    toast.success("Record saved.");
                }}
            >
                Show success
            </button>

            <button
                onClick={() => {
                    toast.error("Request failed.");
                }}
            >
                Show error
            </button>

            <button
                onClick={toast.clearToasts}
            >
                Clear notifications
            </button>
        </>
    );
}

function renderToast() {
    return render(
        <ToastProvider>
            <TestComponent />
        </ToastProvider>
    );
}

describe("ToastProvider", () => {
    it("displays success notifications", async () => {
        const user = userEvent.setup();

        renderToast();

        await user.click(
            screen.getByText("Show success")
        );

        expect(
            screen.getByText("Record saved.")
        ).toBeInTheDocument();
    });

    it("displays error notifications", async () => {
        const user = userEvent.setup();

        renderToast();

        await user.click(
            screen.getByText("Show error")
        );

        expect(
            screen.getByRole("alert")
        ).toHaveTextContent("Request failed.");
    });

    it("supports dismissing notifications", async () => {
        const user = userEvent.setup();

        renderToast();

        await user.click(
            screen.getByText("Show success")
        );

        await user.click(
            screen.getByRole("button", {
                name: "Dismiss notification"
            })
        );

        expect(
            screen.queryByText("Record saved.")
        ).not.toBeInTheDocument();
    });

    it("supports clearing notifications", async () => {
        const user = userEvent.setup();

        renderToast();

        await user.click(
            screen.getByText("Show success")
        );

        await user.click(
            screen.getByText("Show error")
        );

        await user.click(
            screen.getByText("Clear notifications")
        );

        expect(
            screen.queryByText("Record saved.")
        ).not.toBeInTheDocument();

        expect(
            screen.queryByText("Request failed.")
        ).not.toBeInTheDocument();
    });

    it("automatically dismisses success notifications", () => {
        vi.useFakeTimers();

        const view = renderToast();

        try {
            fireEvent.click(
                screen.getByText("Show success")
            );

            expect(
                screen.getByText("Record saved.")
            ).toBeInTheDocument();

            act(() => {
                vi.advanceTimersByTime(5000);
            });

            expect(
                screen.queryByText("Record saved.")
            ).not.toBeInTheDocument();
        } finally {
            view.unmount();
            vi.useRealTimers();
        }
    });
});