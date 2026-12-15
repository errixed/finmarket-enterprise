"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { RefreshCw, RotateCcw, Send } from "lucide-react";
import {
    Alert,
    Button,
    Card,
    ConfirmDialog,
    ErrorState,
    LoadingState,
    PageHeader,
    StatusBadge,
    useToast
} from "@/components/ui";
import { useAuth } from "@/auth/AuthContext";
import { ROUTES, routePaths } from "@/config/routes";
import { ROLES } from "@/types/auth";
import { formatDateTime } from "@/utils/formatters";
import { getErrorMessage } from "@/api/errorUtils";
import { deliveryApi } from "../api/deliveryApi";
import {
    useAuthorizedCampaigns,
    useDeliveryDetail
} from "../hooks/useDeliveries";
import ProviderStatusBanner from "../components/ProviderStatusBanner";
import {
    canProcessDelivery,
    canRetryDelivery,
    formatDeliveryProviderLabel,
    getRecipientDisplay,
    isScheduledInFuture,
    MAX_DELIVERY_RETRIES
} from "../types/delivery";
import styles from "../components/Delivery.module.css";

type DeliveryDetailsPageProps = {
    id: string;
};

type ActionType = "process" | "retry" | null;

export default function DeliveryDetailsPage({ id }: DeliveryDetailsPageProps) {
    const { role } = useAuth();
    const toast = useToast();

    const isAdmin = role === ROLES.ADMIN;
    const canOperate =
        role === ROLES.ADVISOR || role === ROLES.MARKETING_SPECIALIST;

    const { data, loading, error, reload } = useDeliveryDetail(id);
    const { campaigns } = useAuthorizedCampaigns(role);
    const [pendingAction, setPendingAction] = useState<ActionType>(null);

    const job = data?.job ?? null;

    const campaignTitle = useMemo(() => {
        if (!job) return null;
        return campaigns.find((c) => c._id === job.campaignId)?.title ?? null;
    }, [campaigns, job]);

    const handleConfirmAction = async () => {
        if (!job || !pendingAction) return;

        try {
            if (pendingAction === "process") {
                const updated = await deliveryApi.process(job._id);
                if (updated.deliveryStatus === "SENT") {
                    toast.success("Delivery processed and marked as SENT.");
                } else {
                    toast.warning(
                        updated.errorMessage ||
                            "Delivery attempt finished with FAILED status."
                    );
                }
            } else {
                await deliveryApi.retry(job._id);
                toast.success("Delivery returned to PENDING queue for retry.");
            }
            setPendingAction(null);
            reload();
        } catch (err) {
            toast.error(getErrorMessage(err));
            throw err;
        }
    };

    if (loading && !job) {
        return (
            <section className={styles.page}>
                <PageHeader
                    title="Delivery Details"
                    backHref={ROUTES.DELIVERIES}
                    backLabel="Back to Deliveries"
                />
                <Card>
                    <LoadingState message="Loading delivery details..." />
                </Card>
            </section>
        );
    }

    if (error || !job) {
        return (
            <section className={styles.page}>
                <PageHeader
                    title="Delivery Details"
                    backHref={ROUTES.DELIVERIES}
                    backLabel="Back to Deliveries"
                />
                <Card>
                    <ErrorState
                        title="Unable to load delivery details"
                        message={error || "Delivery job not found."}
                        onRetry={reload}
                    />
                </Card>
            </section>
        );
    }

    const futureScheduled =
        job.deliveryStatus === "PENDING" &&
        isScheduledInFuture(job.scheduledAt);
    const retryExhausted =
        job.deliveryStatus === "FAILED" &&
        !job.outcomeUncertain &&
        job.attempts >= MAX_DELIVERY_RETRIES;

    return (
        <section className={styles.page}>
            <PageHeader
                title={
                    job.channel === "EMAIL"
                        ? job.content.subject || "Email Delivery"
                        : "Facebook Page Delivery"
                }
                description={`Job ID ${job._id}`}
                backHref={ROUTES.DELIVERIES}
                backLabel="Back to Deliveries"
                actions={
                    <nav
                        className={styles.rowActions}
                        aria-label="Delivery detail actions"
                    >
                        <Button
                            variant="secondary"
                            size="sm"
                            icon={<RefreshCw size={16} />}
                            onClick={reload}
                            disabled={loading}
                        >
                            Refresh
                        </Button>

                        {canOperate && canProcessDelivery(job) && (
                            <Button
                                variant="primary"
                                size="sm"
                                icon={<Send size={16} />}
                                onClick={() => setPendingAction("process")}
                            >
                                Process Delivery
                            </Button>
                        )}

                        {canOperate && canRetryDelivery(job) && (
                            <Button
                                variant="primary"
                                size="sm"
                                icon={<RotateCcw size={16} />}
                                onClick={() => setPendingAction("retry")}
                            >
                                Retry Delivery
                            </Button>
                        )}
                    </nav>
                }
            />

            {isAdmin && (
                <Alert variant="info" title="Read-only oversight view">
                    Administrators can inspect delivery status, timestamps, and
                    audit details. Processing and retrying deliveries are
                    disabled for Admin accounts.
                </Alert>
            )}

            <ProviderStatusBanner providerStatus={data?.providerStatus ?? null} />

            {job.outcomeUncertain && (
                <Alert
                    variant="warning"
                    title="Uncertain provider outcome — retry blocked"
                >
                    The provider timed out or returned an ambiguous response
                    after dispatch started. Automatic and manual retries are
                    blocked to prevent duplicate sends. Verify delivery state
                    with the external provider before taking further action.
                </Alert>
            )}

            {retryExhausted && (
                <Alert variant="warning" title="Maximum retry limit reached">
                    This delivery reached the maximum of {MAX_DELIVERY_RETRIES}{" "}
                    attempts and cannot be retried automatically.
                </Alert>
            )}

            {futureScheduled && job.scheduledAt && (
                <Alert variant="info" title="Scheduled for future delivery">
                    This delivery is scheduled for{" "}
                    {formatDateTime(job.scheduledAt)} and cannot be processed
                    before its scheduled time.
                </Alert>
            )}

            {job.errorMessage && (
                <Alert variant="error" title="Provider error details">
                    {job.errorMessage}
                </Alert>
            )}

            <section className={styles.detailGrid}>
                <Card
                    title="Delivery Summary"
                    description="Current status, target, and execution provider."
                >
                    <dl className={styles.metaList}>
                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Status</dt>
                            <dd className={styles.metaValue}>
                                <span className={styles.badgeCluster}>
                                    <StatusBadge status={job.deliveryStatus} />
                                    {job.outcomeUncertain && (
                                        <StatusBadge
                                            status="UNCERTAIN"
                                            label="Uncertain Outcome"
                                            variant="warning"
                                        />
                                    )}
                                </span>
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Channel</dt>
                            <dd className={styles.metaValue}>
                                {job.channel === "EMAIL"
                                    ? "Email"
                                    : "Facebook Page"}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>
                                Recipient / Target
                            </dt>
                            <dd className={styles.metaValue}>
                                {getRecipientDisplay(job)}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Campaign</dt>
                            <dd className={styles.metaValue}>
                                {canOperate ? (
                                    <Link
                                        href={routePaths.campaignDetails(
                                            job.campaignId
                                        )}
                                        className={styles.inlineLink}
                                    >
                                        {campaignTitle ?? job.campaignId}
                                    </Link>
                                ) : (
                                    <span className={styles.mono}>
                                        {job.campaignId}
                                    </span>
                                )}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Provider</dt>
                            <dd className={styles.metaValue}>
                                {formatDeliveryProviderLabel(job.provider)}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Execution Mode</dt>
                            <dd className={styles.metaValue}>
                                <StatusBadge
                                    status={
                                        job.simulated ? "SIMULATED" : "LIVE"
                                    }
                                    label={
                                        job.simulated
                                            ? "Simulated (Mock)"
                                            : "Live Provider"
                                    }
                                    variant={job.simulated ? "info" : "success"}
                                />
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Attempts</dt>
                            <dd className={styles.metaValue}>
                                {job.attempts} / {MAX_DELIVERY_RETRIES}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>
                                Provider Message ID
                            </dt>
                            <dd className={`${styles.metaValue} ${styles.mono}`}>
                                {job.providerMessageId ?? "—"}
                            </dd>
                        </article>
                    </dl>
                </Card>

                <Card
                    title="Audit Timestamps & Identifiers"
                    description="Lifecycle timestamps and deduplication references."
                >
                    <dl className={styles.metaList}>
                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Created At</dt>
                            <dd className={styles.metaValue}>
                                {formatDateTime(job.createdAt)}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Scheduled At</dt>
                            <dd className={styles.metaValue}>
                                {job.scheduledAt
                                    ? formatDateTime(job.scheduledAt)
                                    : "Immediate"}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>
                                Processing Started
                            </dt>
                            <dd className={styles.metaValue}>
                                {formatDateTime(job.processingStartedAt)}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Last Attempt</dt>
                            <dd className={styles.metaValue}>
                                {formatDateTime(job.lastAttemptAt)}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Sent At</dt>
                            <dd className={styles.metaValue}>
                                {formatDateTime(job.sentAt)}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Last Updated</dt>
                            <dd className={styles.metaValue}>
                                {formatDateTime(job.updatedAt)}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>
                                Idempotency Key
                            </dt>
                            <dd className={`${styles.metaValue} ${styles.mono}`}>
                                {job.idempotencyKey ?? "—"}
                            </dd>
                        </article>

                        <article className={styles.metaItem}>
                            <dt className={styles.metaLabel}>Delivery Job ID</dt>
                            <dd className={`${styles.metaValue} ${styles.mono}`}>
                                {job._id}
                            </dd>
                        </article>
                    </dl>
                </Card>
            </section>

            <Card
                title="Message Content"
                description="Plain-text preview of the queued communication payload."
            >
                <section className={styles.form}>
                    {job.channel === "EMAIL" && (
                        <article className={styles.metaItem}>
                            <span className={styles.metaLabel}>Subject</span>
                            <p className={styles.metaValue}>
                                {job.content.subject || "(No subject)"}
                            </p>
                        </article>
                    )}

                    <article className={styles.metaItem}>
                        <span className={styles.metaLabel}>Body</span>
                        <p className={styles.contentBox}>{job.content.body}</p>
                    </article>
                </section>
            </Card>

            <ConfirmDialog
                open={Boolean(pendingAction)}
                title={
                    pendingAction === "process"
                        ? "Process delivery now?"
                        : "Retry failed delivery?"
                }
                description={
                    pendingAction === "process"
                        ? `This will re-verify campaign eligibility${
                              job.channel === "EMAIL"
                                  ? " and lead marketing consent"
                                  : ""
                          } and dispatch this ${job.channel.toLowerCase()} delivery.`
                        : "This will return the failed delivery job to PENDING status so it can be processed again."
                }
                confirmLabel={
                    pendingAction === "process"
                        ? "Process Now"
                        : "Return to Queue"
                }
                variant="primary"
                onConfirm={handleConfirmAction}
                onClose={() => setPendingAction(null)}
            />
        </section>
    );
}