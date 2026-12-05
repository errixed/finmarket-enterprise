"use client";

import {
    useState,
    type FormEvent
} from "react";

import Link from "next/link";

import {
    Alert,
    Button,
    Card,
    ErrorState,
    LoadingState,
    PageHeader,
    StatusBadge,
    useToast
} from "@/components/ui";

import {
    ROUTES,
    routePaths
} from "@/config/routes";

import type {
    AdvisorProfile
} from "@/types/auth";

import { identityApi } from "../api/identityApi";

import { useIdentityResource } from "../hooks/useIdentityResource";
import { useIdentityMutation } from "../hooks/useIdentityMutation";

import AdvisorProfileFields, {
    toProfileInput,
    type ProfileFormValue
} from "../components/AdvisorProfileFields";

import styles from "./IdentityPages.module.css";

function toFormValue(
    profile: AdvisorProfile
): ProfileFormValue {
    return {
        specialties: profile.specialties.join(", "),
        consultationTypes: profile.consultationTypes,
        bio: profile.bio,
        isPublic: profile.isPublic
    };
}

function ProfileForm({
    profile
}: {
    profile: AdvisorProfile;
}) {
    const toast = useToast();
    const mutation = useIdentityMutation();

    const [baseline, setBaseline] =
        useState(toFormValue(profile));

    const [value, setValue] =
        useState(toFormValue(profile));

    const changed =
        JSON.stringify(value) !==
        JSON.stringify(baseline);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!changed) {
            return;
        }

        await mutation.execute(async () => {
            const response =
                await identityApi.updateAdvisorProfile(
                    profile.id,
                    toProfileInput(value)
                );

            const updated =
                toFormValue(response.data);

            setBaseline(updated);
            setValue(updated);

            toast.success(
                "Advisor profile updated successfully."
            );
        });
    }

    return (
        <>
            <Card title="Profile visibility">
                <StatusBadge
                    status={baseline.isPublic ? "PUBLIC" : "PRIVATE"}
                    variant={baseline.isPublic ? "success" : "neutral"}
                />

                <p className={styles.muted}>
                    {baseline.isPublic
                        ? "Your profile appears in the public advisor directory."
                        : "Your profile is visible only to you and authorized operations."}
                </p>

                {baseline.isPublic && (
                    <Link
                        href={routePaths.advisorDetails(profile.id)}
                        className={styles.link}
                    >
                        View public profile
                    </Link>
                )}
            </Card>

            <Card
                title="Professional information"
                description="Manage your specialties, consultation types and biography."
            >
                <form
                    className={styles.form}
                    onSubmit={handleSubmit}
                >
                    {mutation.error && (
                        <Alert variant="error">
                            {mutation.error}
                        </Alert>
                    )}

                    <AdvisorProfileFields
                        value={value}
                        onChange={setValue}
                        disabled={mutation.pending}
                    />

                    <div className={styles.actions}>
                        <Button
                            variant="secondary"
                            disabled={mutation.pending}
                            onClick={() => {
                                setValue(baseline);
                                mutation.clearError();
                            }}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            loading={mutation.pending}
                            disabled={!changed}
                        >
                            Save profile
                        </Button>
                    </div>
                </form>
            </Card>
        </>
    );
}

export default function AdvisorProfilePage() {
    const resource = useIdentityResource(
        identityApi.getOwnAdvisorProfile
    );

    return (
        <div className={styles.page}>
            <PageHeader
                title="Advisor Profile"
                description="Manage your professional and public profile."
                backHref={ROUTES.ACCOUNT}
            />

            {resource.loading ? (
                <LoadingState message="Loading advisor profile..." />
            ) : resource.error ? (
                <ErrorState
                    message={resource.error}
                    onRetry={resource.reload}
                />
            ) : resource.data ? (
                <ProfileForm
                    key={resource.data.id}
                    profile={resource.data}
                />
            ) : null}
        </div>
    );
}