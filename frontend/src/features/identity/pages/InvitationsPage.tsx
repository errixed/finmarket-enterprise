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

import { collaborationApi } from "../api/collaborationApi";
import { useIdentityResource } from "../hooks/useIdentityResource";

import RelationshipTable from "../components/RelationshipTable";

import type {
    Relationship
} from "../types/identity";

import { getAdvisorName } from "../utils/relationship";

import styles from "./IdentityPages.module.css";

type SelectedAction = {
    record: Relationship;
    action: "accept" | "decline";
};

export default function InvitationsPage() {
    const toast = useToast();

    const resource = useIdentityResource(
        collaborationApi.listRelationships
    );

    const [selected, setSelected] =
        useState<SelectedAction | null>(null);

    async function respond() {
        if (!selected) {
            return;
        }

        if (selected.action === "accept") {
            await collaborationApi.accept(
                selected.record._id
            );

            toast.success("Invitation accepted.");
        } else {
            await collaborationApi.decline(
                selected.record._id
            );

            toast.success("Invitation declined.");
        }

        resource.reload();
    }

    return (
        <div className={styles.page}>
            <PageHeader
                title="Invitations"
                description="Review and respond to Financial Advisor collaboration invitations."
            />

            {resource.loading ? (
                <LoadingState message="Loading invitations..." />
            ) : resource.error ? (
                <ErrorState
                    message={resource.error}
                    onRetry={resource.reload}
                />
            ) : (
                <RelationshipTable
                    records={resource.data ?? []}
                    mode="specialist"
                    disabled={selected !== null}
                    actions={record =>
                        record.status === "PENDING" ? (
                            <div className={styles.tableActions}>
                                <Button
                                    size="sm"
                                    disabled={selected !== null}
                                    onClick={() => setSelected({
                                        record,
                                        action: "accept"
                                    })}
                                >
                                    Accept
                                </Button>

                                <Button
                                    size="sm"
                                    variant="secondary"
                                    disabled={selected !== null}
                                    onClick={() => setSelected({
                                        record,
                                        action: "decline"
                                    })}
                                >
                                    Decline
                                </Button>
                            </div>
                        ) : null
                    }
                />
            )}

            {selected && (
                <ConfirmDialog
                    open
                    title={
                        selected.action === "accept"
                            ? "Accept invitation?"
                            : "Decline invitation?"
                    }
                    description={
                        `${selected.action === "accept" ? "Accept" : "Decline"} the collaboration invitation from ${getAdvisorName(selected.record)}?`
                    }
                    confirmLabel={
                        selected.action === "accept"
                            ? "Accept"
                            : "Decline"
                    }
                    variant={
                        selected.action === "accept"
                            ? "primary"
                            : "danger"
                    }
                    onConfirm={respond}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}