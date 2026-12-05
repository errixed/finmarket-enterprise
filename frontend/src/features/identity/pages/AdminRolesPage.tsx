"use client";

import {
    Alert,
    Card,
    DataTable,
    ErrorState,
    LoadingState,
    PageHeader
} from "@/components/ui";

import { Check, Minus } from "lucide-react";

import { getRoleLabel } from "@/config/roleLabels";

import { adminApi } from "../api/adminApi";
import { useIdentityResource } from "../hooks/useIdentityResource";

import styles from "./IdentityPages.module.css";

type PermissionRow = {
    permission: string;
};

export default function AdminRolesPage() {
    const resource = useIdentityResource(
        adminApi.listRoles
    );

    const roles = resource.data ?? [];

    const permissions = [
        ...new Set(
            roles.flatMap(role => role.permissions)
        )
    ].sort();

    const rows: PermissionRow[] =
        permissions.map(permission => ({
            permission
        }));

    return (
        <div className={styles.page}>
            <PageHeader
                title="Roles and Permissions"
                description="Review fixed platform roles and their assigned permissions."
            />

            <Alert variant="info">
                Platform roles and permissions are fixed by
                the backend authorization configuration.
                They cannot be edited from this interface.
            </Alert>

            {resource.loading ? (
                <LoadingState message="Loading roles..." />
            ) : resource.error ? (
                <ErrorState
                    message={resource.error}
                    onRetry={resource.reload}
                />
            ) : (
                <>
                    {roles.map(role => (
                        <Card
                            key={role.role}
                            title={getRoleLabel(role.role)}
                            description={`${role.permissions.length} assigned permissions`}
                        >
                            <ul className={styles.permissionList}>
                                {role.permissions.map(permission => (
                                    <li key={permission}>
                                        {permission}
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    ))}

                    <Card title="Permission matrix">
                        <DataTable
                            data={rows}
                            getRowId={row => row.permission}
                            ariaLabel="Permission matrix"
                            columns={[
                                {
                                    key: "permission",
                                    header: "Permission",
                                    render: row => row.permission
                                },
                                ...roles.map(role => ({
                                    key: role.role,
                                    header: getRoleLabel(role.role),
                                    render: (row: PermissionRow) =>
                                        role.permissions.includes(
                                            row.permission
                                        ) ? (
                                            <span aria-label="Granted">
                                                <Check
                                                    size={18}
                                                    color="var(--color-success)"
                                                    aria-hidden="true"
                                                />
                                            </span>
                                        ) : (
                                            <span aria-label="Not granted">
                                                <Minus
                                                    size={18}
                                                    aria-hidden="true"
                                                />
                                            </span>
                                        )
                                }))
                            ]}
                        />
                    </Card>
                </>
            )}
        </div>
    );
}