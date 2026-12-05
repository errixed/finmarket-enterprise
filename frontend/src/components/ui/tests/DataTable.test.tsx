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

import DataTable, {
    type DataTableColumn
} from "../DataTable";

type RecordItem = {
    id: string;
    name: string;
};

const records: RecordItem[] = [
    { id: "1", name: "First record" },
    { id: "2", name: "Second record" }
];

const columns: DataTableColumn<RecordItem>[] = [
    {
        key: "name",
        header: "Name",
        sortable: true,
        render: record => record.name
    }
];

const getRowId = (record: RecordItem) =>
    record.id;

describe("DataTable", () => {
    it("renders columns and records", () => {
        render(
            <DataTable
                columns={columns}
                data={records}
                getRowId={getRowId}
            />
        );

        expect(
            screen.getByRole("columnheader", {
                name: "Name"
            })
        ).toBeInTheDocument();

        expect(
            screen.getByText("First record")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Second record")
        ).toBeInTheDocument();
    });

    it("displays the empty state", () => {
        render(
            <DataTable
                columns={columns}
                data={[]}
                getRowId={getRowId}
            />
        );

        expect(
            screen.getByText("No records found")
        ).toBeInTheDocument();
    });

    it("displays the loading state", () => {
        render(
            <DataTable
                columns={columns}
                data={records}
                getRowId={getRowId}
                loading
            />
        );

        expect(
            screen.getByText("Loading records...")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("First record")
        ).not.toBeInTheDocument();
    });

    it("supports column sorting", async () => {
        const user = userEvent.setup();
        const onSortChange = vi.fn();

        render(
            <DataTable
                columns={columns}
                data={records}
                getRowId={getRowId}
                sort={{
                    key: "name",
                    direction: "asc"
                }}
                onSortChange={onSortChange}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Name"
            })
        );

        expect(onSortChange).toHaveBeenCalledWith({
            key: "name",
            direction: "desc"
        });
    });

    it("renders row actions", async () => {
        const user = userEvent.setup();
        const onEdit = vi.fn();

        render(
            <DataTable
                columns={columns}
                data={records}
                getRowId={getRowId}
                actions={record => (
                    <button
                        onClick={() => {
                            onEdit(record.id);
                        }}
                    >
                        Edit {record.name}
                    </button>
                )}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Edit First record"
            })
        );

        expect(onEdit).toHaveBeenCalledWith("1");
    });
});