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

import Button from "../Button";

describe("Button", () => {
    it("renders its label", () => {
        render(<Button>Save record</Button>);

        expect(
            screen.getByRole("button", {
                name: "Save record"
            })
        ).toBeInTheDocument();
    });

    it("handles clicks", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(
            <Button onClick={onClick}>
                Save
            </Button>
        );

        await user.click(
            screen.getByRole("button")
        );

        expect(onClick).toHaveBeenCalledOnce();
    });

    it("prevents clicks while loading", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(
            <Button
                loading
                onClick={onClick}
            >
                Saving
            </Button>
        );

        const button =
            screen.getByRole("button");

        expect(button).toBeDisabled();

        expect(button).toHaveAttribute(
            "aria-busy",
            "true"
        );

        await user.click(button);

        expect(onClick).not.toHaveBeenCalled();
    });

    it("supports disabled state", () => {
        render(
            <Button disabled>
                Delete
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toBeDisabled();
    });

    it("does not submit forms by default", () => {
        render(<Button>Cancel</Button>);

        expect(
            screen.getByRole("button")
        ).toHaveAttribute("type", "button");
    });
});