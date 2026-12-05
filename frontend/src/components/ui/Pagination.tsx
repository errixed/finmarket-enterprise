"use client";

import {
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import Button from "./Button";

import styles from "./Pagination.module.css";

export type PaginationProps = {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
    pageSizeOptions?: readonly number[];
    disabled?: boolean;
};

export default function Pagination({
    page,
    pageSize,
    total,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [10, 20, 50],
    disabled = false
}: PaginationProps) {
    const safeSize = Math.max(
        1,
        Math.floor(pageSize)
    );

    const safeTotal = Math.max(
        0,
        Math.floor(total)
    );

    const totalPages = Math.max(
        1,
        Math.ceil(safeTotal / safeSize)
    );

    const currentPage = Math.min(
        totalPages,
        Math.max(1, Math.floor(page))
    );

    const firstRecord =
        safeTotal === 0
            ? 0
            : (currentPage - 1) * safeSize + 1;

    const lastRecord = Math.min(
        currentPage * safeSize,
        safeTotal
    );

    const sizes = Array.from(
        new Set([...pageSizeOptions, safeSize])
    ).sort((first, second) => first - second);

    return (
        <nav
            className={styles.pagination}
            aria-label="Pagination"
        >
            <p
                className={styles.summary}
                aria-live="polite"
            >
                Showing {firstRecord}–{lastRecord} of {safeTotal} records
            </p>

            <div className={styles.controls}>
                {onPageSizeChange && (
                    <label className={styles.size}>
                        Rows per page

                        <select
                            value={safeSize}
                            disabled={disabled}
                            onChange={event => {
                                onPageSizeChange(
                                    Number(event.target.value)
                                );
                            }}
                        >
                            {sizes.map(size => (
                                <option
                                    key={size}
                                    value={size}
                                >
                                    {size}
                                </option>
                            ))}
                        </select>
                    </label>
                )}

                <Button
                    variant="secondary"
                    size="sm"
                    aria-label="Previous page"
                    disabled={
                        disabled || currentPage <= 1
                    }
                    onClick={() => {
                        onPageChange(currentPage - 1);
                    }}
                >
                    <ChevronLeft size={16} />
                </Button>

                <span className={styles.pageNumber}>
                    Page {currentPage} of {totalPages}
                </span>

                <Button
                    variant="secondary"
                    size="sm"
                    aria-label="Next page"
                    disabled={
                        disabled ||
                        currentPage >= totalPages
                    }
                    onClick={() => {
                        onPageChange(currentPage + 1);
                    }}
                >
                    <ChevronRight size={16} />
                </Button>
            </div>
        </nav>
    );
}