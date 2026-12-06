"use client";

import { useState } from "react";

import {
    Button,
    ConfirmDialog,
    ErrorState,
    LoadingState,
    PageHeader,
    useToast
} from "@/components/ui";

import { adminApi } from "../api/adminApi";
import { useIdentityResource } from "../hooks/useIdentityResource";

import RelationshipTable from "../components/RelationshipTable";

import type {
    Relationship
} from "../types/identity";

import {
    getAdvisorName,
    getSpecialistName
} from "../utils/relationship";

import styles from "./IdentityPages.module.css";

export default function AdminAssignmentsPage() {
    const toast = useToast();

    const resource = useIdentityResource(
        adminApi.listAssignments
    );

    const [selected, setSelected] =
        useState<Relationship | null>(null);

    async function revoke() {
        if (!selected) {
            return;
        }

        await adminApi.revokeAssignment(
            selected._id
        );

        toast.success(
            "Collaboration relationship revoked."
        );

        resource.reload();
    }

    return (
        <div className={styles.page}>
            <PageHeader
                title="Relationship Management"
                description="Review advisor and Marketing Specialist relationships across the platform."
            />

            {resource.loading ? (
                <LoadingState message="Loading relationships..." />
            ) : resource.error ? (
                <ErrorState
                    message={resource.error}
                    onRetry={resource.reload}
                />
            ) : (
                <RelationshipTable
                    records={resource.data ?? []}
                    mode="admin"
                    disabled={selected !== null}
                    actions={record =>
                        record.status === "ACCEPTED" ? (
                            <Button
                                size="sm"
                                variant="danger"
                                disabled={selected !== null}
                                onClick={() => setSelected(record)}
                            >
                                Revoke
                            </Button>
                        ) : null
                    }
                />
            )}

            {selected && (
                <ConfirmDialog
                    open
                    title="Revoke collaboration?"
                    description={`Revoke the relationship between ${getAdvisorName(selected)} and ${getSpecialistName(selected)}?`}
                    confirmLabel="Revoke relationship"
                    onConfirm={revoke}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}