"use client";

import {
    useState,
    type FormEvent
} from "react";

import {
    Alert,
    Button,
    Card,
    ConfirmDialog,
    ErrorState,
    Input,
    LoadingState,
    PageHeader,
    Select,
    useToast
} from "@/components/ui";

import { isObjectId } from "@/utils/identifiers";

import { collaborationApi } from "../api/collaborationApi";

import { useIdentityResource } from "../hooks/useIdentityResource";
import { useIdentityMutation } from "../hooks/useIdentityMutation";

import RelationshipTable from "../components/RelationshipTable";

import type {
    Relationship
} from "../types/identity";

import { validateEmail } from "../utils/validation";
import { getSpecialistName } from "../utils/relationship";

import styles from "./IdentityPages.module.css";

export default function CollaborationPage() {
    const toast = useToast();
    const mutation = useIdentityMutation();

    const resource = useIdentityResource(
        collaborationApi.listRelationships
    );

    const [method, setMethod] = useState("email");
    const [recipient, setRecipient] = useState("");
    const [fieldError, setFieldError] = useState("");

    const [selected, setSelected] =
        useState<Relationship | null>(null);

    async function invite(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        const value = recipient.trim();

        const validation = method === "email"
            ? validateEmail(value)
            : isObjectId(value)
                ? ""
                : "Enter a valid Specialist User ID.";

        setFieldError(validation);

        if (validation) {
            return;
        }

        await mutation.execute(async () => {
            await collaborationApi.invite(
                method === "email"
                    ? { specialistEmail: value.toLowerCase() }
                    : { specialistUserId: value }
            );

            setRecipient("");

            toast.success(
                "Collaboration invitation sent."
            );

            resource.reload();
        });
    }

    async function revoke() {
        if (!selected) {
            return;
        }

        await collaborationApi.revoke(selected._id);

        toast.success("Relationship revoked.");

        resource.reload();
    }

    const disabled =
        mutation.pending || selected !== null;

    return (
        <div className={styles.page}>
            <PageHeader
                title="Specialist Relationships"
                description="Invite Marketing Specialists and manage collaboration relationships."
            />

            <Card
                title="Invite a Marketing Specialist"
                description="The Specialist must accept the invitation before collaboration is authorized."
            >
                <form
                    className={styles.form}
                    onSubmit={invite}
                    noValidate
                >
                    {mutation.error && (
                        <Alert variant="error">
                            {mutation.error}
                        </Alert>
                    )}

                    <div className={styles.fieldGrid}>
                        <Select
                            label="Invite using"
                            value={method}
                            disabled={disabled}
                            options={[
                                { value: "email", label: "Email address" },
                                { value: "id", label: "User ID" }
                            ]}
                            onChange={event => {
                                setMethod(event.target.value);
                                setRecipient("");
                                setFieldError("");
                            }}
                        />

                        <Input
                            label={
                                method === "email"
                                    ? "Specialist email"
                                    : "Specialist User ID"
                            }
                            value={recipient}
                            required
                            disabled={disabled}
                            error={fieldError}
                            onChange={event =>
                                setRecipient(event.target.value)
                            }
                        />
                    </div>

                    <div className={styles.actions}>
                        <Button
                            type="submit"
                            loading={mutation.pending}
                            disabled={selected !== null}
                        >
                            Send invitation
                        </Button>
                    </div>
                </form>
            </Card>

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
                    mode="advisor"
                    disabled={disabled}
                    actions={record =>
                        record.status === "ACCEPTED" ? (
                            <Button
                                size="sm"
                                variant="danger"
                                disabled={disabled}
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
                    title="Revoke relationship?"
                    description={`Revoke collaboration access for ${getSpecialistName(selected)}? Existing assigned campaign access must no longer be authorized.`}
                    confirmLabel="Revoke relationship"
                    onConfirm={revoke}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}