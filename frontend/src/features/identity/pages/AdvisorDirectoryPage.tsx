"use client";

import {
    useEffect,
    useState
} from "react";

import Link from "next/link";

import {
    PageHeader,
    Card,
    Input,
    LoadingState,
    ErrorState,
    EmptyState
} from "@/components/ui";

import { identityApi } from "../api/identityApi";

import {
    getErrorMessage,
    isRequestCancelled
} from "@/api/errorUtils";

import type {
    AdvisorProfile
} from "@/types/auth";

import { routePaths } from "@/config/routes";

import {
    formatLabel,
    getInitials
} from "@/utils/formatters";

import styles from "./AdvisorDirectoryPage.module.css";

export default function AdvisorDirectoryPage() {
    const [advisors, setAdvisors] =
        useState<AdvisorProfile[]>([]);

    const [search, setSearch] =
        useState("");

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [requestVersion, setRequestVersion] =
        useState(0);

    useEffect(() => {
        const controller = new AbortController();

        async function loadAdvisors() {
            try {
                const response =
                    await identityApi.listAdvisors(
                        controller.signal
                    );

                if (!controller.signal.aborted) {
                    setAdvisors(response.data);
                    setError("");
                }
            } catch (error) {
                if (
                    !controller.signal.aborted &&
                    !isRequestCancelled(error)
                ) {
                    setError(getErrorMessage(error));
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadAdvisors();

        return () => {
            controller.abort();
        };
    }, [requestVersion]);

    function retry() {
        setLoading(true);
        setError("");

        setRequestVersion(previous =>
            previous + 1
        );
    }

    const query = search.trim().toLowerCase();

    const filteredAdvisors = advisors.filter(
        advisor => {
            const searchable = [
                advisor.name ?? "",
                advisor.bio,
                ...advisor.specialties,
                ...advisor.consultationTypes.map(
                    formatLabel
                )
            ].join(" ").toLowerCase();

            return searchable.includes(query);
        }
    );

    return (
        <section className={styles.page}>
            <PageHeader
                title="Find a Financial Advisor"
                description="Explore financial advisors and their areas of specialization."
            />

            <Card>
                <Input
                    label="Search advisors"
                    placeholder="Search by name or specialty"
                    value={search}
                    disabled={loading}
                    onChange={event => {
                        setSearch(event.target.value);
                    }}
                />
            </Card>

            {loading ? (
                <Card>
                    <LoadingState
                        message="Loading advisors..."
                    />
                </Card>
            ) : error ? (
                <Card>
                    <ErrorState
                        message={error}
                        onRetry={retry}
                    />
                </Card>
            ) : filteredAdvisors.length === 0 ? (
                <Card>
                    <EmptyState
                        title="No advisors found"
                        description="Try searching for a different name or specialty."
                    />
                </Card>
            ) : (
                <div className={styles.grid}>
                    {filteredAdvisors.map(advisor => (
                        <Card key={advisor.id}>
                            <div className={styles.profile}>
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

                                        <p className={styles.subtitle}>
                                            Financial Advisor
                                        </p>
                                    </div>
                                </div>

                                <div className={styles.tags}>
                                    {advisor.specialties.map(
                                        (specialty, index) => (
                                            <span key={`${specialty}-${index}`}>
                                                {specialty}
                                            </span>
                                        )
                                    )}
                                </div>

                                <p className={styles.biography}>
                                    {advisor.bio ||
                                        "No biography available."}
                                </p>

                                <div>
                                    <h3 className={styles.sectionTitle}>
                                        Consultation types
                                    </h3>

                                    <p className={styles.subtitle}>
                                        {advisor.consultationTypes
                                            .map(formatLabel)
                                            .join(", ") || "Not specified"}
                                    </p>
                                </div>

                                <Link
                                    href={routePaths.advisorDetails(advisor.id)}
                                    className={styles.profileLink}
                                >
                                    View profile
                                </Link>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </section>
    );
}