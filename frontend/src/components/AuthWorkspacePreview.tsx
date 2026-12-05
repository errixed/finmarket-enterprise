"use client";

import { useAuth } from "@/auth/AuthContext";

import {
    PageHeader,
    Card,
    StatusBadge
} from "@/components/ui";

import { getRoleLabel } from "@/config/roleLabels";
import { formatDateTime } from "@/utils/formatters";

import styles from "./AuthWorkspacePreview.module.css";

type AuthWorkspacePreviewProps = {
    title: string;
};

export default function AuthWorkspacePreview({
    title
}: AuthWorkspacePreviewProps) {
    const {
        user,
        role,
        advisorId,
        permissions
    } = useAuth();

    if (!user || !role) {
        return null;
    }

    return (
        <>
            <PageHeader
                title={title}
                description="Shared workspace foundation."
            />

            <div className={styles.grid}>
                <Card title="Authenticated identity">
                    <dl className={styles.details}>
                        <dt>Name</dt>
                        <dd>{user.name}</dd>

                        <dt>Email</dt>
                        <dd>{user.email}</dd>

                        <dt>Role</dt>
                        <dd>{getRoleLabel(role)}</dd>

                        <dt>User ID</dt>
                        <dd>{user.id}</dd>

                        <dt>Advisor ID</dt>
                        <dd>{advisorId ?? "Not applicable"}</dd>

                        <dt>Status</dt>
                        <dd>
                            <StatusBadge
                                status={
                                    user.isActive
                                        ? "ACTIVE"
                                        : "INACTIVE"
                                }
                            />
                        </dd>

                        <dt>Created</dt>
                        <dd>{formatDateTime(user.createdAt)}</dd>
                    </dl>
                </Card>

                <Card title="Assigned permissions">
                    <div className={styles.permissions}>
                        {permissions.map(permission => (
                            <span
                                key={permission}
                                className={styles.permission}
                            >
                                {permission}
                            </span>
                        ))}
                    </div>
                </Card>
            </div>
        </>
    );
}