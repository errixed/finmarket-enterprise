"use client";

import type { ReactNode } from "react";

import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown
} from "lucide-react";

import LoadingState from "./LoadingState";
import EmptyState from "./EmptyState";

import styles from "./DataTable.module.css";

export type SortDirection = "asc" | "desc";

export type TableSort = {
    key: string;
    direction: SortDirection;
};

export type DataTableColumn<T> = {
    key: string;
    header: string;
    render: (row: T) => ReactNode;
    sortable?: boolean;
    align?: "left" | "center" | "right";
    width?: string;
};

export type DataTableProps<T> = {
    columns: readonly DataTableColumn<T>[];
    data: readonly T[];
    getRowId: (row: T) => string;
    loading?: boolean;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyAction?: ReactNode;
    actions?: (row: T) => ReactNode;
    sort?: TableSort;
    onSortChange?: (sort: TableSort) => void;
    ariaLabel?: string;
};

export default function DataTable<T>({
    columns,
    data,
    getRowId,
    loading = false,
    emptyTitle = "No records found",
    emptyDescription = "There are no records to display.",
    emptyAction,
    actions,
    sort,
    onSortChange,
    ariaLabel = "Records"
}: DataTableProps<T>) {
    const columnCount =
        columns.length + (actions ? 1 : 0);

    function handleSort(key: string) {
        const direction =
            sort?.key === key &&
            sort.direction === "asc"
                ? "desc"
                : "asc";

        onSortChange?.({
            key,
            direction
        });
    }

    return (
        <div
            className={styles.wrapper}
            role="region"
            aria-label={`${ariaLabel} table container`}
            tabIndex={0}
        >
            <table
                className={styles.table}
                aria-label={ariaLabel}
                aria-busy={loading}
            >
                <thead>
                    <tr>
                        {columns.map(column => {
                            const sortable =
                                column.sortable &&
                                Boolean(onSortChange);

                            const activeSort =
                                sort?.key === column.key
                                    ? sort.direction
                                    : undefined;

                            return (
                                <th
                                    key={column.key}
                                    scope="col"
                                    style={{
                                        width: column.width,
                                        textAlign:
                                            column.align ?? "left"
                                    }}
                                    aria-sort={
                                        sortable
                                            ? activeSort === "asc"
                                                ? "ascending"
                                                : activeSort === "desc"
                                                    ? "descending"
                                                    : "none"
                                            : undefined
                                    }
                                >
                                    {sortable ? (
                                        <button
                                            type="button"
                                            disabled={loading}
                                            className={styles.sortButton}
                                            onClick={() => {
                                                handleSort(column.key);
                                            }}
                                        >
                                            {column.header}

                                            {activeSort === "asc" ? (
                                                <ArrowUp size={14} />
                                            ) : activeSort === "desc" ? (
                                                <ArrowDown size={14} />
                                            ) : (
                                                <ArrowUpDown size={14} />
                                            )}
                                        </button>
                                    ) : column.header}
                                </th>
                            );
                        })}

                        {actions && (
                            <th
                                scope="col"
                                className={styles.actionHeading}
                            >
                                Actions
                            </th>
                        )}
                    </tr>
                </thead>

                <tbody>
                    {loading ? (
                        <tr>
                            <td colSpan={columnCount}>
                                <LoadingState
                                    message="Loading records..."
                                />
                            </td>
                        </tr>
                    ) : data.length === 0 ? (
                        <tr>
                            <td colSpan={columnCount}>
                                <EmptyState
                                    title={emptyTitle}
                                    description={emptyDescription}
                                    action={emptyAction}
                                />
                            </td>
                        </tr>
                    ) : (
                        data.map(row => (
                            <tr key={getRowId(row)}>
                                {columns.map(column => (
                                    <td
                                        key={column.key}
                                        style={{
                                            textAlign:
                                                column.align ?? "left"
                                        }}
                                    >
                                        {column.render(row)}
                                    </td>
                                ))}

                                {actions && (
                                    <td>
                                        <div className={styles.actions}>
                                            {actions(row)}
                                        </div>
                                    </td>
                                )}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}