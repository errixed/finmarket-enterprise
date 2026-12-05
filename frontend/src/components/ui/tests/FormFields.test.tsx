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

import Input from "../Input";
import Select from "../Select";
import Textarea from "../Textarea";

describe("Shared form fields", () => {
    it("associates an input with its label", () => {
        render(<Input label="Email address" />);

        expect(
            screen.getByLabelText("Email address")
        ).toBeInTheDocument();
    });

    it("displays required state", () => {
        render(
            <Input
                label="Name"
                required
            />
        );

        expect(
            screen.getByRole("textbox", {
                name: "Name"
            })
        ).toBeRequired();
    });

    it("displays validation errors", () => {
        render(
            <Input
                label="Email"
                error="Email is required."
            />
        );

        const input =
            screen.getByLabelText("Email");

        expect(input).toHaveAttribute(
            "aria-invalid",
            "true"
        );

        expect(input).toHaveAccessibleDescription(
            "Email is required."
        );

        expect(
            screen.getByText("Email is required.")
        ).toBeInTheDocument();
    });

    it("associates hint text with an input", () => {
        render(
            <Input
                label="Name"
                hint="Enter your full name."
            />
        );

        expect(
            screen.getByLabelText("Name")
        ).toHaveAccessibleDescription(
            "Enter your full name."
        );
    });

    it("supports text input changes", async () => {
        const user = userEvent.setup();

        render(<Input label="Name" />);

        const input =
            screen.getByLabelText("Name");

        await user.type(input, "Test User");

        expect(input).toHaveValue("Test User");
    });

    it("supports select options", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <Select
                label="Status"
                defaultValue=""
                placeholder="Select status"
                options={[
                    {
                        value: "ACTIVE",
                        label: "Active"
                    },
                    {
                        value: "INACTIVE",
                        label: "Inactive"
                    }
                ]}
                onChange={onChange}
            />
        );

        const select =
            screen.getByLabelText("Status");

        await user.selectOptions(
            select,
            "ACTIVE"
        );

        expect(select).toHaveValue("ACTIVE");
        expect(onChange).toHaveBeenCalled();
    });

    it("supports multiline text", async () => {
        const user = userEvent.setup();

        render(
            <Textarea label="Description" />
        );

        const textarea =
            screen.getByLabelText("Description");

        await user.type(
            textarea,
            "First line{enter}Second line"
        );

        expect(textarea).toHaveValue(
            "First line\nSecond line"
        );
    });

    it("supports disabled form controls", () => {
        render(
            <Input
                label="Name"
                disabled
            />
        );

        expect(
            screen.getByLabelText("Name")
        ).toBeDisabled();
    });
});