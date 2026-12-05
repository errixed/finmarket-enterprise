"use client";

import {
    useEffect,
    useState
} from "react";

import {
    PageHeader,
    Card,
    LoadingState,
    ErrorState,
    EmptyState
} from "@/components/ui";

import { identityApi } from "../api/identityApi";

import ApiError from "@/api/ApiError";

import {
    getErrorMessage,
    isRequestCancelled
} from "@/api/errorUtils";

import {
    isObjectId
} from "@/utils/identifiers";

import {
    formatLabel,
    getInitials
} from "@/utils/formatters";

import { ROUTES } from "@/config/routes";

import type { AdvisorProfile } from "@/types/auth";

import styles from "./AdvisorDetailsPage.module.css";

type AdvisorDetailsPageProps = {
    id: string;
};

export default function AdvisorDetailsPage({
    id
}: AdvisorDetailsPageProps) {
    const [advisor, setAdvisor] =
        useState<AdvisorProfile | null>(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [notFound, setNotFound] =
        useState(false);

    const [requestVersion, setRequestVersion] =
        useState(0);

    const validId = isObjectId(id);

    useEffect(() => {
        if (!validId) {
            return;
        }

        const controller = new AbortController();

        async function loadAdvisor() {
            try {
                const response =
                    await identityApi.getAdvisor(
                        id,
                        controller.signal
                    );

                if (!controller.signal.aborted) {
                    setAdvisor(response.data);
                    setError("");
                    setNotFound(false);
                }
            } catch (error) {
                if (
                    controller.signal.aborted ||
                    isRequestCancelled(error)
                ) {
                    return;
                }

                if (
                    error instanceof ApiError &&
                    error.isNotFound
                ) {
                    setNotFound(true);
                } else {
                    setError(getErrorMessage(error));
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadAdvisor();

        return () => {
            controller.abort();
        };
    }, [id, validId, requestVersion]);

    function retry() {
        setLoading(true);
        setError("");
        setNotFound(false);
        setAdvisor(null);

        setRequestVersion(previous =>
            previous + 1
        );
    }

    return (
        <section className={styles.page}>
            <PageHeader
                title="Advisor Profile"
                backHref={ROUTES.ADVISORS}
                backLabel="Back to advisors"
            />

            {!validId || notFound ? (
                <Card>
                    <EmptyState
                        title="Advisor not found"
                        description="This advisor profile is unavailable."
                    />
                </Card>
            ) : loading ? (
                <Card>
                    <LoadingState
                        message="Loading advisor profile..."
                    />
                </Card>
            ) : error ? (
                <Card>
                    <ErrorState
                        message={error}
                        onRetry={retry}
                    />
                </Card>
            ) : advisor ? (
                <>
                    <Card>
                        <div className={styles.identity}>
                            <div className={styles.avatar}>
                                {getInitials(
                                    advisor.name ?? "Advisor"
                                )}
                            </div>

                            <div>
                                <h2>
                                    {advisor.name ?? "Financial Advisor"}
                                </h2>

                                <p>Financial Advisor</p>
                            </div>
                        </div>
                    </Card>

                    <Card title="About">
                        <p className={styles.bio}>
                            {advisor.bio ||
                                "No biography available."}
                        </p>
                    </Card>

                    <Card title="Areas of specialization">
                        <div className={styles.tags}>
                            {advisor.specialties.length > 0
                                ? advisor.specialties.map(
                                    (specialty, index) => (
                                        <span key={`${specialty}-${index}`}>
                                            {specialty}
                                        </span>
                                    )
                                )
                                : <p>No specialties specified.</p>}
                        </div>
                    </Card>

                    <Card title="Consultation types">
                        <div className={styles.tags}>
                            {advisor.consultationTypes.length > 0
                                ? advisor.consultationTypes.map(
                                    (type, index) => (
                                        <span key={`${type}-${index}`}>
                                            {formatLabel(type)}
                                        </span>
                                    )
                                )
                                : <p>No consultation types specified.</p>}
                        </div>
                    </Card>
                </>
            ) : null}
        </section>
    );
}