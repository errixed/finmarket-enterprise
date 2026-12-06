"use client";

import { useState } from "react";
import Link from "next/link";

import {
    Button,
    Card,
    ConfirmDialog,
    DataTable,
    ErrorState,
    Input,
    LoadingState,
    PageHeader,
    Pagination,
    Select,
    StatusBadge,
    useToast,
    type DataTableColumn,
    type TableSort
} from "@/components/ui";

import { useAuth } from "@/auth/AuthContext";
import { routePaths } from "@/config/routes";
import { getRoleLabel } from "@/config/roleLabels";
import { formatDateTime } from "@/utils/formatters";

import type { User } from "@/types/auth";

import { adminApi } from "../api/adminApi";
import { useIdentityResource } from "../hooks/useIdentityResource";

import styles from "./IdentityPages.module.css";

const columns: DataTableColumn<User>[] = [
    {
        key: "name",
        header: "Name",
        sortable: true,
        render: user => (
            <Link
                href={routePaths.adminUserDetails(user.id)}
                className={styles.link}
            >
                {user.name}
            </Link>
        )
    },
    {
        key: "email",
        header: "Email",
        sortable: true,
        render: user => user.email
    },
    {
        key: "role",
        header: "Role",
        sortable: true,
        render: user => getRoleLabel(user.role)
    },
    {
        key: "isActive",
        header: "Status",
        sortable: true,
        render: user => (
            <StatusBadge
                status={user.isActive ? "ACTIVE" : "INACTIVE"}
            />
        )
    },
    {
        key: "createdAt",
        header: "Created",
        sortable: true,
        render: user => formatDateTime(user.createdAt)
    }
];

function sortValue(
    user: User,
    key: string
): string {
    switch (key) {
        case "name":
            return user.name;

        case "email":
            return user.email;

        case "role":
            return getRoleLabel(user.role);

        case "isActive":
            return user.isActive ? "Active" : "Inactive";

        default:
            return user.createdAt;
    }
}

export default function AdminUsersPage() {
    const { user: currentUser } = useAuth();

    const toast = useToast();

    const resource = useIdentityResource(
        adminApi.listUsers
    );

    const [search, setSearch] = useState("");
    const [role, setRole] = useState("");
    const [status, setStatus] = useState("");

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [sort, setSort] = useState<TableSort>({
        key: "createdAt",
        direction: "desc"
    });

    const [selected, setSelected] =
        useState<User | null>(null);

    const query = search.trim().toLowerCase();

    const filtered = (resource.data ?? [])
        .filter(user =>
            (
                !query ||
                `${user.name} ${user.email}`
                    .toLowerCase()
                    .includes(query)
            ) &&
            (!role || user.role === role) &&
            (
                !status ||
                status === (user.isActive ? "ACTIVE" : "INACTIVE")
            )
        )
        .sort((first, second) => {
            const result = sortValue(first, sort.key)
                .localeCompare(sortValue(second, sort.key));

            return sort.direction === "asc"
                ? result
                : -result;
        });

    const currentPage = Math.min(
        page,
        Math.max(
            1,
            Math.ceil(filtered.length / pageSize)
        )
    );

    async function updateStatus() {
        if (!selected) {
            return;
        }

        await adminApi.updateUserStatus(
            selected.id,
            !selected.isActive
        );

        toast.success(
            selected.isActive
                ? "User deactivated."
                : "User activated."
        );

        resource.reload();
    }

    function resetFilters() {
        setSearch("");
        setRole("");
        setStatus("");
        setPage(1);
    }

    return (
        <div className={styles.page}>
            <PageHeader
                title="User Management"
                description="Review platform users and manage account availability."
            />

            {resource.loading ? (
                <LoadingState message="Loading users..." />
            ) : resource.error ? (
                <ErrorState
                    message={resource.error}
                    onRetry={resource.reload}
                />
            ) : (
                <Card title="Platform users">
                    <div className={styles.filters}>
                        <Input
                            label="Search users"
                            placeholder="Name or email"
                            value={search}
                            disabled={selected !== null}
                            onChange={event => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                        />

                        <Select
                            label="Role"
                            value={role}
                            disabled={selected !== null}
                            options={[
                                { value: "", label: "All roles" },
                                { value: "ADMIN", label: "Administrator" },
                                { value: "ADVISOR", label: "Financial Advisor" },
                                { value: "MARKETING_SPECIALIST", label: "Marketing Specialist" }
                            ]}
                            onChange={event => {
                                setRole(event.target.value);
                                setPage(1);
                            }}
                        />

                        <Select
                            label="Status"
                            value={status}
                            disabled={selected !== null}
                            options={[
                                { value: "", label: "All statuses" },
                                { value: "ACTIVE", label: "Active" },
                                { value: "INACTIVE", label: "Inactive" }
                            ]}
                            onChange={event => {
                                setStatus(event.target.value);
                                setPage(1);
                            }}
                        />
                    </div>

                    <div className={styles.actions}>
                        <Button
                            variant="secondary"
                            size="sm"
                            disabled={selected !== null}
                            onClick={resetFilters}
                        >
                            Reset filters
                        </Button>
                    </div>

                    <DataTable
                        data={filtered.slice(
                            (currentPage - 1) * pageSize,
                            currentPage * pageSize
                        )}
                        columns={columns}
                        getRowId={user => user.id}
                        sort={sort}
                        onSortChange={value => {
                            if (!selected) {
                                setSort(value);
                                setPage(1);
                            }
                        }}
                        ariaLabel="Platform users"
                        emptyTitle="No users found"
                        actions={user => (
                            <div className={styles.tableActions}>
                                <Link
                                    href={routePaths.adminUserDetails(user.id)}
                                    className={styles.link}
                                >
                                    Details
                                </Link>

                                {user.id !== currentUser?.id && (
                                    <Button
                                        size="sm"
                                        variant={
                                            user.isActive
                                                ? "danger"
                                                : "secondary"
                                        }
                                        disabled={selected !== null}
                                        onClick={() => setSelected(user)}
                                    >
                                        {user.isActive
                                            ? "Deactivate"
                                            : "Activate"}
                                    </Button>
                                )}
                            </div>
                        )}
                    />

                    <Pagination
                        page={currentPage}
                        pageSize={pageSize}
                        total={filtered.length}
                        disabled={selected !== null}
                        onPageChange={setPage}
                        onPageSizeChange={size => {
                            setPageSize(size);
                            setPage(1);
                        }}
                    />
                </Card>
            )}

            {selected && (
                <ConfirmDialog
                    open
                    title={
                        selected.isActive
                            ? "Deactivate account?"
                            : "Activate account?"
                    }
                    description={
                        selected.isActive
                            ? `Deactivate ${selected.name}? Existing authentication tokens will become invalid.`
                            : `Restore account access for ${selected.name}?`
                    }
                    confirmLabel={
                        selected.isActive
                            ? "Deactivate"
                            : "Activate"
                    }
                    variant={
                        selected.isActive
                            ? "danger"
                            : "primary"
                    }
                    onConfirm={updateStatus}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}