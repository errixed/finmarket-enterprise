"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, RefreshCw, RotateCcw, Send, Eye } from "lucide-react";
import {
    Alert,
    Button,
    Card,
    ConfirmDialog,
    DataTable,
    ErrorState,
    Input,
    PageHeader,
    Pagination,
    Select,
    StatusBadge,
    useToast,
    type DataTableColumn,
    type SelectOption
} from "@/components/ui";
import { useAuth } from "@/auth/AuthContext";
import { ROUTES, routePaths } from "@/config/routes";
import { ROLES } from "@/types/auth";
import { formatDateTime, formatNumber } from "@/utils/formatters";
import { getErrorMessage } from "@/api/errorUtils";
import { deliveryApi } from "../api/deliveryApi";
import { useAuthorizedCampaigns, useDeliveryHistory } from "../hooks/useDeliveries";
import ProviderStatusBanner from "../components/ProviderStatusBanner";
import {
    canProcessDelivery,
    canRetryDelivery,
    DELIVERY_CHANNELS,
    DELIVERY_PROVIDERS,
    DELIVERY_STATUSES,
    formatDeliveryProviderLabel,
    getRecipientDisplay,
    isScheduledInFuture,
    type DeliveryChannel,
    type DeliveryJob,
    type DeliveryListFilters,
    type DeliveryProvider,
    type DeliveryStatus
} from "../types/delivery";
import styles from "../components/Delivery.module.css";

type PendingAction = { type: "process" | "retry"; job: DeliveryJob } | null;

const CHANNEL_OPTIONS: SelectOption[] = [
    { value: "", label: "All channels" },
    ...DELIVERY_CHANNELS.map((ch) => ({
        value: ch,
        label: ch === "EMAIL" ? "Email" : "Facebook"
    }))
];

const STATUS_OPTIONS: SelectOption[] = [
    { value: "", label: "All statuses" },
    ...DELIVERY_STATUSES.map((status) => ({
        value: status,
        label: status.charAt(0) + status.slice(1).toLowerCase()
    }))
];

const PROVIDER_OPTIONS: SelectOption[] = [
    { value: "", label: "All providers" },
    ...DELIVERY_PROVIDERS.map((provider) => ({
        value: provider,
        label: formatDeliveryProviderLabel(provider)
    }))
];

const PRESET_TABS: readonly { value: DeliveryStatus | ""; label: string }[] = [
    { value: "", label: "All" },
    { value: "PENDING", label: "Pending" },
    { value: "PROCESSING", label: "Processing" },
    { value: "SENT", label: "Sent" },
    { value: "FAILED", label: "Failed" },
    { value: "CANCELLED", label: "Cancelled" }
];

const INITIAL_FILTERS: DeliveryListFilters = {
    campaignId: "",
    channel: "",
    deliveryStatus: "",
    provider: "",
    createdFrom: "",
    createdTo: "",
    page: 1,
    limit: 10
};

export default function DeliveriesPage() {
    const { role } = useAuth();
    const toast = useToast();

    const isAdmin = role === ROLES.ADMIN;
    const canOperate = role === ROLES.ADVISOR || role === ROLES.MARKETING_SPECIALIST;

    const [filters, setFilters] = useState<DeliveryListFilters>(INITIAL_FILTERS);
    const [pendingAction, setPendingAction] = useState<PendingAction>(null);

    const { data, loading, error, reload } = useDeliveryHistory(filters);
    const { campaigns } = useAuthorizedCampaigns(role);

    const campaignTitleMap = useMemo(() => {
        const map = new Map<string, string>();
        for (const campaign of campaigns) {
            map.set(campaign._id, campaign.title);
        }
        return map;
    }, [campaigns]);

    const campaignSelectOptions = useMemo<SelectOption[]>(
        () => [
            { value: "", label: "All authorized campaigns" },
            ...campaigns.map((campaign) => ({
                value: campaign._id,
                label: `${campaign.title} (${campaign.channel})`
            }))
        ],
        [campaigns]
    );

    const updateFilter = <K extends keyof DeliveryListFilters>(
        key: K,
        value: DeliveryListFilters[K]
    ) => {
        setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
    };

    const hasActiveFilters = Boolean(
        filters.campaignId ||
            filters.channel ||
            filters.deliveryStatus ||
            filters.provider ||
            filters.createdFrom ||
            filters.createdTo
    );

    const handleConfirmAction = async () => {
        if (!pendingAction) return;

        try {
            if (pendingAction.type === "process") {
                const updated = await deliveryApi.process(pendingAction.job._id);
                if (updated.deliveryStatus === "SENT") {
                    toast.success("Delivery processed and marked as SENT.");
                } else {
                    toast.warning(
                        updated.errorMessage ||
                            "Delivery attempt finished with FAILED status."
                    );
                }
            } else {
                await deliveryApi.retry(pendingAction.job._id);
                toast.success("Delivery returned to PENDING queue for retry.");
            }
            setPendingAction(null);
            reload();
        } catch (err) {
            toast.error(getErrorMessage(err));
            throw err;
        }
    };

    const columns = useMemo<DataTableColumn<DeliveryJob>[]>(
        () => [
            {
                key: "campaign",
                header: "Campaign & Channel",
                render: (job) => (
                    <article>
                        <span className={styles.cellPrimary}>
                            {campaignTitleMap.get(job.campaignId) ??
                                `Campaign …${job.campaignId.slice(-6)}`}
                        </span>
                        <span className={styles.cellSecondary}>
                            {job.channel === "EMAIL" ? "Email" : "Facebook"}
                            {job.content.subject ? ` · ${job.content.subject}` : ""}
                        </span>
                    </article>
                )
            },
            {
                key: "recipient",
                header: "Recipient / Target",
                render: (job) => (
                    <span>
                        <span className={styles.cellPrimary}>
                            {getRecipientDisplay(job)}
                        </span>
                        {job.scheduledAt && job.deliveryStatus === "PENDING" && (
                            <span className={styles.cellSecondary}>
                                {isScheduledInFuture(job.scheduledAt)
                                    ? `Scheduled ${formatDateTime(job.scheduledAt)}`
                                    : `Due since ${formatDateTime(job.scheduledAt)}`}
                            </span>
                        )}
                    </span>
                )
            },
            {
                key: "status",
                header: "Status",
                render: (job) => (
                    <span className={styles.badgeCluster}>
                        <StatusBadge status={job.deliveryStatus} />
                        {job.outcomeUncertain && (
                            <StatusBadge
                                status="UNCERTAIN"
                                label="Uncertain"
                                variant="warning"
                            />
                        )}
                    </span>
                )
            },
            {
                key: "provider",
                header: "Provider & Mode",
                render: (job) => (
                    <span>
                        <span className={`${styles.cellPrimary} ${styles.mono}`}>
                            {formatDeliveryProviderLabel(job.provider)}
                        </span>
                        <span className={styles.cellSecondary}>
                            {job.simulated ? "Simulated" : "Live"} · {job.attempts}{" "}
                            {job.attempts === 1 ? "attempt" : "attempts"}
                        </span>
                    </span>
                )
            },
            {
                key: "timestamp",
                header: "Activity",
                render: (job) => (
                    <span>
                        <span className={styles.cellPrimary}>
                            {job.sentAt
                                ? `Sent ${formatDateTime(job.sentAt)}`
                                : formatDateTime(job.createdAt)}
                        </span>
                        <span className={styles.cellSecondary}>
                            Created {formatDateTime(job.createdAt)}
                        </span>
                    </span>
                )
            }
        ],
        [campaignTitleMap]
    );

    const statusCounts = data?.statusCounts;
    const totalCount = statusCounts
        ? statusCounts.PENDING +
          statusCounts.PROCESSING +
          statusCounts.SENT +
          statusCounts.FAILED +
          statusCounts.CANCELLED
        : null;
    const pagination = data?.pagination;
    const items = data?.items ?? [];

    return (
        <section className={styles.page}>
            <PageHeader
                title="Deliveries"
                description={
                    isAdmin
                        ? "Read-only platform delivery history and provider status overview."
                        : "Queue, monitor, process, and retry authorized email and Facebook deliveries."
                }
                actions={
                    <nav className={styles.rowActions} aria-label="Delivery actions">
                        <Button
                            variant="secondary"
                            size="sm"
                            icon={<RefreshCw size={16} />}
                            onClick={reload}
                            disabled={loading}
                        >
                            Refresh
                        </Button>
                        {canOperate && (
                            <Link
                                href={ROUTES.DELIVERIES_CREATE}
                                className={styles.linkButton}
                            >
                                <Plus size={16} aria-hidden="true" />
                                Queue Delivery
                            </Link>
                        )}
                    </nav>
                }
            />

            {isAdmin && (
                <Alert variant="info" title="Read-only oversight mode">
                    Administrators can inspect delivery history, statuses, and
                    provider configuration across the platform. Queueing,
                    processing, and retrying deliveries are restricted to
                    Advisors and assigned Marketing Specialists.
                </Alert>
            )}

            <ProviderStatusBanner providerStatus={data?.providerStatus ?? null} />

            {statusCounts && (
                <section
                    aria-label="Delivery status summary"
                    className={styles.metricsGrid}
                >
                    <article className={styles.metricCard}>
                        <span className={styles.metricLabel}>Pending</span>
                        <span className={styles.metricValue}>
                            {formatNumber(statusCounts.PENDING, 0)}
                        </span>
                    </article>
                    <article className={styles.metricCard}>
                        <span className={styles.metricLabel}>Processing</span>
                        <span className={styles.metricValue}>
                            {formatNumber(statusCounts.PROCESSING, 0)}
                        </span>
                    </article>
                    <article className={styles.metricCard}>
                        <span className={styles.metricLabel}>Sent</span>
                        <span className={styles.metricValue}>
                            {formatNumber(statusCounts.SENT, 0)}
                        </span>
                    </article>
                    <article className={styles.metricCard}>
                        <span className={styles.metricLabel}>Failed</span>
                        <span className={styles.metricValue}>
                            {formatNumber(statusCounts.FAILED, 0)}
                        </span>
                    </article>
                    <article className={styles.metricCard}>
                        <span className={styles.metricLabel}>Cancelled</span>
                        <span className={styles.metricValue}>
                            {formatNumber(statusCounts.CANCELLED, 0)}
                        </span>
                    </article>
                </section>
            )}

            <Card
                title="Filter Deliveries"
                description="Narrow delivery history by campaign, channel, status, provider, or date range."
            >
                <div className={styles.filterGrid}>
                    {canOperate ? (
                        <Select
                            label="Campaign"
                            value={filters.campaignId ?? ""}
                            options={campaignSelectOptions}
                            onChange={(e) => updateFilter("campaignId", e.target.value)}
                        />
                    ) : (
                        <Input
                            label="Campaign ID"
                            placeholder="24-character campaign ID"
                            value={filters.campaignId ?? ""}
                            onChange={(e) => updateFilter("campaignId", e.target.value)}
                        />
                    )}

                    <Select
                        label="Channel"
                        value={filters.channel ?? ""}
                        options={CHANNEL_OPTIONS}
                        onChange={(e) =>
                            updateFilter("channel", e.target.value as DeliveryChannel | "")
                        }
                    />

                    <Select
                        label="Status"
                        value={filters.deliveryStatus ?? ""}
                        options={STATUS_OPTIONS}
                        onChange={(e) =>
                            updateFilter(
                                "deliveryStatus",
                                e.target.value as DeliveryStatus | ""
                            )
                        }
                    />

                    <Select
                        label="Provider"
                        value={filters.provider ?? ""}
                        options={PROVIDER_OPTIONS}
                        onChange={(e) =>
                            updateFilter(
                                "provider",
                                e.target.value as DeliveryProvider | ""
                            )
                        }
                    />

                    <Input
                        label="Created From"
                        type="date"
                        value={filters.createdFrom ?? ""}
                        onChange={(e) => updateFilter("createdFrom", e.target.value)}
                    />

                    <Input
                        label="Created To"
                        type="date"
                        value={filters.createdTo ?? ""}
                        onChange={(e) => updateFilter("createdTo", e.target.value)}
                    />
                </div>

                {hasActiveFilters && (
                    <div className={styles.filterActions}>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setFilters(INITIAL_FILTERS)}
                        >
                            Reset Filters
                        </Button>
                    </div>
                )}
            </Card>

            <Card
                title="Delivery History"
                description={
                    pagination
                        ? `Showing ${items.length} of ${pagination.total} delivery job${pagination.total === 1 ? "" : "s"}.`
                        : "Authorized delivery jobs."
                }
            >
                <nav
                    className={styles.statusTabs}
                    aria-label="Delivery status presets"
                >
                    {PRESET_TABS.map((tab) => {
                        const active = (filters.deliveryStatus ?? "") === tab.value;
                        const count =
                            tab.value === ""
                                ? totalCount
                                : statusCounts
                                  ? statusCounts[tab.value]
                                  : null;

                        return (
                            <button
                                key={tab.label}
                                type="button"
                                aria-pressed={active}
                                className={`${styles.statusTab} ${
                                    active ? styles.statusTabActive : ""
                                }`}
                                onClick={() => updateFilter("deliveryStatus", tab.value)}
                            >
                                <span>{tab.label}</span>
                                {count !== null && (
                                    <span className={styles.tabCount}>
                                        {formatNumber(count, 0)}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </nav>

                {filters.deliveryStatus === "FAILED" && (
                    <Alert variant="warning" title="Failed delivery retry policy">
                        Only definite provider rejections below the retry limit can
                        be retried. Jobs flagged as Uncertain are blocked from retry
                        to prevent duplicate sends.
                    </Alert>
                )}

                {error ? (
                    <ErrorState
                        title="Unable to load delivery history"
                        message={error}
                        onRetry={reload}
                    />
                ) : (
                    <>
                        <DataTable
                            columns={columns}
                            data={items}
                            getRowId={(job) => job._id}
                            loading={loading}
                            ariaLabel="Delivery jobs"
                            emptyTitle={
                                hasActiveFilters
                                    ? "No deliveries match these filters"
                                    : "No deliveries yet"
                            }
                            emptyDescription={
                                hasActiveFilters
                                    ? "Try clearing or broadening one of your filter criteria."
                                    : canOperate
                                      ? "Queue an authorized email or Facebook delivery from an active campaign to get started."
                                      : "Delivery records will appear here once Advisors or Specialists queue campaign communications."
                            }
                            emptyAction={
                                hasActiveFilters ? (
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => setFilters(INITIAL_FILTERS)}
                                    >
                                        Clear Filters
                                    </Button>
                                ) : canOperate ? (
                                    <Link
                                        href={ROUTES.DELIVERIES_CREATE}
                                        className={styles.linkButton}
                                    >
                                        <Plus size={16} aria-hidden="true" />
                                        Queue Delivery
                                    </Link>
                                ) : undefined
                            }
                            actions={(job) => (
                                <div className={styles.rowActions}>
                                    <Link
                                        href={routePaths.deliveryDetails(job._id)}
                                        className={styles.inlineLink}
                                    >
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            icon={<Eye size={14} />}
                                        >
                                            Details
                                        </Button>
                                    </Link>

                                    {canOperate && canProcessDelivery(job) && (
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            icon={<Send size={14} />}
                                            onClick={() =>
                                                setPendingAction({
                                                    type: "process",
                                                    job
                                                })
                                            }
                                        >
                                            Process
                                        </Button>
                                    )}

                                    {canOperate && canRetryDelivery(job) && (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            icon={<RotateCcw size={14} />}
                                            onClick={() =>
                                                setPendingAction({
                                                    type: "retry",
                                                    job
                                                })
                                            }
                                        >
                                            Retry
                                        </Button>
                                    )}
                                </div>
                            )}
                        />

                        {pagination && pagination.total > 0 && (
                            <div className={styles.paginationWrap}>
                                <Pagination
                                    page={pagination.page}
                                    pageSize={pagination.limit}
                                    total={pagination.total}
                                    disabled={loading}
                                    onPageChange={(nextPage) =>
                                        setFilters((prev) => ({
                                            ...prev,
                                            page: nextPage
                                        }))
                                    }
                                    onPageSizeChange={(nextLimit) =>
                                        setFilters((prev) => ({
                                            ...prev,
                                            limit: nextLimit,
                                            page: 1
                                        }))
                                    }
                                />
                            </div>
                        )}
                    </>
                )}
            </Card>

            <ConfirmDialog
                open={Boolean(pendingAction)}
                title={
                    pendingAction?.type === "process"
                        ? "Process delivery now?"
                        : "Retry failed delivery?"
                }
                description={
                    pendingAction?.type === "process"
                        ? `This will re-verify campaign eligibility${
                              pendingAction.job.channel === "EMAIL"
                                  ? " and lead marketing consent"
                                  : ""
                          } and dispatch the ${pendingAction.job.channel.toLowerCase()} delivery via ${formatDeliveryProviderLabel(
                              pendingAction.job.provider
                          )}.`
                        : "This will return the failed delivery job to PENDING status so it can be processed again."
                }
                confirmLabel={
                    pendingAction?.type === "process"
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