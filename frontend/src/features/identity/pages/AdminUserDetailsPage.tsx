"use client";

import {
    useCallback,
    useState
} from "react";

import {
    Button,
    Card,
    ConfirmDialog,
    EmptyState,
    ErrorState,
    LoadingState,
    PageHeader,
    StatusBadge,
    useToast
} from "@/components/ui";

import { useAuth } from "@/auth/AuthContext";
import { ROUTES } from "@/config/routes";
import { getRoleLabel } from "@/config/roleLabels";
import { formatDateTime } from "@/utils/formatters";
import { isObjectId } from "@/utils/identifiers";

import { adminApi } from "../api/adminApi";
import { useIdentityResource } from "../hooks/useIdentityResource";

import styles from "./IdentityPages.module.css";

function UserDetails({ id }: { id: string }) {
    const { user: currentUser } = useAuth();
    const toast = useToast();

    const [confirmOpen, setConfirmOpen] =
        useState(false);

    const loader = useCallback(
        async (signal: AbortSignal) => {
            const [user, permissions] =
                await Promise.all([
                    adminApi.getUser(id, signal),
                    adminApi.getUserPermissions(id, signal)
                ]);

            return {
                data: {
                    user: user.data,
                    permissions: permissions.data
                }
            };
        },
        [id]
    );

    const resource = useIdentityResource(loader);

    const user = resource.data?.user;
    const permissions = resource.data?.permissions;

    async function updateStatus() {
        if (!user) {
            return;
        }

        await adminApi.updateUserStatus(
            user.id,
            !user.isActive
        );

        toast.success("User status updated.");

        resource.reload();
    }

    return (
        <div className={styles.page}>
            <PageHeader
                title="User Details"
                description="Review account information and effective permissions."
                backHref={ROUTES.ADMIN_USERS}
                actions={
                    user && user.id !== currentUser?.id ? (
                        <Button
                            variant={user.isActive ? "danger" : "primary"}
                            disabled={confirmOpen}
                            onClick={() => setConfirmOpen(true)}
                        >
                            {user.isActive ? "Deactivate" : "Activate"}
                        </Button>
                    ) : null
                }
            />

            {resource.loading ? (
                <LoadingState message="Loading user details..." />
            ) : resource.error ? (
                <ErrorState
                    message={resource.error}
                    onRetry={resource.reload}
                />
            ) : user && permissions ? (
                <>
                    <Card title="Account information">
                        <dl className={styles.summaryGrid}>
                            <div className={styles.summaryItem}>
                                <dt>Full name</dt>
                                <dd>{user.name}</dd>
                            </div>

                            <div className={styles.summaryItem}>
                                <dt>Email address</dt>
                                <dd>{user.email}</dd>
                            </div>

                            <div className={styles.summaryItem}>
                                <dt>Role</dt>
                                <dd>{getRoleLabel(user.role)}</dd>
                            </div>

                            <div className={styles.summaryItem}>
                                <dt>User ID</dt>
                                <dd>{user.id}</dd>
                            </div>

                            <div className={styles.summaryItem}>
                                <dt>Account status</dt>

                                <dd>
                                    <StatusBadge
                                        status={
                                            user.isActive
                                                ? "ACTIVE"
                                                : "INACTIVE"
                                        }
                                    />
                                </dd>
                            </div>

                            <div className={styles.summaryItem}>
                                <dt>Created</dt>
                                <dd>
                                    {formatDateTime(user.createdAt)}
                                </dd>
                            </div>

                            <div className={styles.summaryItem}>
                                <dt>Last updated</dt>
                                <dd>
                                    {formatDateTime(user.updatedAt)}
                                </dd>
                            </div>
                        </dl>
                    </Card>

                    <Card
                        title="Effective permissions"
                        description="Permissions are determined by the assigned fixed role and account status."
                    >
                        {permissions.permissions.length === 0 ? (
                            <EmptyState
                                title="No effective permissions"
                                description="Inactive accounts do not have effective access permissions."
                            />
                        ) : (
                            <ul className={styles.permissionList}>
                                {permissions.permissions.map(permission => (
                                    <li key={permission}>
                                        {permission}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                </>
            ) : null}

            {user && confirmOpen && (
                <ConfirmDialog
                    open
                    title={
                        user.isActive
                            ? "Deactivate account?"
                            : "Activate account?"
                    }
                    description={
                        user.isActive
                            ? `Remove account access for ${user.name}?`
                            : `Restore account access for ${user.name}?`
                    }
                    confirmLabel={
                        user.isActive
                            ? "Deactivate"
                            : "Activate"
                    }
                    variant={
                        user.isActive
                            ? "danger"
                            : "primary"
                    }
                    onConfirm={updateStatus}
                    onClose={() => setConfirmOpen(false)}
                />
            )}
        </div>
    );
}

export default function AdminUserDetailsPage({
    id
}: {
    id: string;
}) {
    if (!isObjectId(id)) {
        return (
            <ErrorState
                title="Invalid user"
                message="The requested user identifier is invalid."
            />
        );
    }

    return (
        <UserDetails
            key={id}
            id={id}
        />
    );
}