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

import Pagination from "../Pagination";

describe("Pagination", () => {
    it("displays the current record range", () => {
        render(
            <Pagination
                page={2}
                pageSize={10}
                total={25}
                onPageChange={vi.fn()}
            />
        );

        expect(
            screen.getByText(
                "Showing 11–20 of 25 records"
            )
        ).toBeInTheDocument();

        expect(
            screen.getByText("Page 2 of 3")
        ).toBeInTheDocument();
    });

    it("disables previous on the first page", () => {
        render(
            <Pagination
                page={1}
                pageSize={10}
                total={25}
                onPageChange={vi.fn()}
            />
        );

        expect(
            screen.getByRole("button", {
                name: "Previous page"
            })
        ).toBeDisabled();
    });

    it("disables next on the last page", () => {
        render(
            <Pagination
                page={3}
                pageSize={10}
                total={25}
                onPageChange={vi.fn()}
            />
        );

        expect(
            screen.getByRole("button", {
                name: "Next page"
            })
        ).toBeDisabled();
    });

    it("requests the next page", async () => {
        const user = userEvent.setup();
        const onPageChange = vi.fn();

        render(
            <Pagination
                page={1}
                pageSize={10}
                total={25}
                onPageChange={onPageChange}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Next page"
            })
        );

        expect(onPageChange).toHaveBeenCalledWith(2);
    });

    it("supports page size changes", async () => {
        const user = userEvent.setup();
        const onPageSizeChange = vi.fn();

        render(
            <Pagination
                page={1}
                pageSize={10}
                total={50}
                onPageChange={vi.fn()}
                onPageSizeChange={onPageSizeChange}
            />
        );

        await user.selectOptions(
            screen.getByRole("combobox"),
            "20"
        );

        expect(
            onPageSizeChange
        ).toHaveBeenCalledWith(20);
    });

    it("handles an empty dataset", () => {
        render(
            <Pagination
                page={1}
                pageSize={10}
                total={0}
                onPageChange={vi.fn()}
            />
        );

        expect(
            screen.getByText(
                "Showing 0–0 of 0 records"
            )
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: "Next page"
            })
        ).toBeDisabled();
    });
});