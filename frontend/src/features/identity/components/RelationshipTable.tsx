"use client";

import { useState } from "react";

import {
    Card,
    DataTable,
    Input,
    Pagination,
    Select,
    StatusBadge,
    type DataTableColumn
} from "@/components/ui";

import { formatDateTime } from "@/utils/formatters";

import type { ReactNode } from "react";

import type {
    Relationship
} from "../types/identity";

import {
    getAdvisorName,
    getSpecialistName,
    getSpecialistEmail
} from "../utils/relationship";

import styles from "../pages/IdentityPages.module.css";

type Props = {
    records: Relationship[];
    mode: "advisor" | "specialist" | "admin";
    actions?: (relationship: Relationship) => ReactNode;
    disabled?: boolean;
};

export default function RelationshipTable({
    records,
    mode,
    actions,
    disabled = false
}: Props) {
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const query = search.trim().toLowerCase();

    const filtered = records.filter(record => {
        const text = [
            getAdvisorName(record),
            getSpecialistName(record),
            getSpecialistEmail(record)
        ].join(" ").toLowerCase();

        return (
            (!query || text.includes(query)) &&
            (!status || record.status === status)
        );
    });

    const currentPage = Math.min(
        page,
        Math.max(
            1,
            Math.ceil(filtered.length / pageSize)
        )
    );

    const visible = filtered.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    const columns: DataTableColumn<Relationship>[] = [];

    if (mode !== "advisor") {
        columns.push({
            key: "advisor",
            header: "Advisor",
            render: getAdvisorName
        });
    }

    if (mode !== "specialist") {
        columns.push({
            key: "specialist",
            header: "Marketing Specialist",
            render: record => (
                <div>
                    <div>{getSpecialistName(record)}</div>

                    <div className={styles.muted}>
                        {getSpecialistEmail(record)}
                    </div>
                </div>
            )
        });
    }

    columns.push(
        {
            key: "status",
            header: "Status",
            render: record => (
                <StatusBadge status={record.status} />
            )
        },
        {
            key: "createdAt",
            header: "Invited",
            render: record =>
                formatDateTime(record.createdAt)
        },
        {
            key: "acceptedAt",
            header: "Accepted",
            render: record =>
                formatDateTime(record.acceptedAt)
        },
        {
            key: "revokedAt",
            header: "Revoked",
            render: record =>
                formatDateTime(record.revokedAt)
        }
    );

    return (
        <Card title="Relationship history">
            <div className={styles.filters}>
                <Input
                    label="Search"
                    placeholder="Search relationships"
                    value={search}
                    disabled={disabled}
                    onChange={event => {
                        setSearch(event.target.value);
                        setPage(1);
                    }}
                />

                <Select
                    label="Status"
                    value={status}
                    disabled={disabled}
                    options={[
                        { value: "", label: "All statuses" },
                        { value: "PENDING", label: "Pending" },
                        { value: "ACCEPTED", label: "Accepted" },
                        { value: "DECLINED", label: "Declined" },
                        { value: "REVOKED", label: "Revoked" }
                    ]}
                    onChange={event => {
                        setStatus(event.target.value);
                        setPage(1);
                    }}
                />
            </div>

            <DataTable
                data={visible}
                columns={columns}
                getRowId={record => record._id}
                actions={actions}
                ariaLabel="Relationships"
                emptyTitle="No relationships found"
                emptyDescription="No relationships match the selected filters."
            />

            <Pagination
                page={currentPage}
                pageSize={pageSize}
                total={filtered.length}
                disabled={disabled}
                onPageChange={setPage}
                onPageSizeChange={size => {
                    setPageSize(size);
                    setPage(1);
                }}
            />
        </Card>
    );
}