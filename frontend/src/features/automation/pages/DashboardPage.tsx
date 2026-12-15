"use client";

import Link from "next/link";

import { Card, ErrorState, LoadingState, PageHeader } from "@/components/ui";
import { useAuth } from "@/auth/AuthContext";
import { ROUTES } from "@/config/routes";

import { automationApi } from "../api/automationApi";
import type { AnalyticsSummary } from "../api/automationTypes";
import { useApiData } from "../hooks/useApiData";
import CountChart from "../components/CountChart";
import ExecutionsTable from "../components/ExecutionsTable";
import MetricTile, { SCOPE_LABEL, conversionLabel, formatCount } from "../components/MetricTile";

import styles from "../components/automation.module.css";

// Role-aware tiles. Everything comes from /analytics/summary, which the
// backend already scopes: advisors see their own records, specialists only
// their assigned campaigns (no lead data), admins platform totals.
function tilesFor(data: AnalyticsSummary) {
    const { leads, campaigns, deliveries } = data.business;

    if (leads) {
        return [
            { label: "Leads", value: formatCount(leads.total), hint: `${formatCount(leads.converted)} converted` },
            { label: "Conversion rate", value: conversionLabel(leads), hint: "Converted leads out of all leads" },
            { label: "Active campaigns", value: formatCount(campaigns.active), hint: `${formatCount(campaigns.total)} total` },
            { label: "Deliveries sent", value: formatCount(deliveries.sent), hint: `${formatCount(deliveries.failed)} failed` }
        ];
    }

    return [
        { label: "Assigned campaigns", value: formatCount(campaigns.total), hint: `${formatCount(campaigns.completed)} completed` },
        { label: "Active campaigns", value: formatCount(campaigns.active), hint: "Currently running" },
        { label: "Deliveries sent", value: formatCount(deliveries.sent), hint: `${formatCount(deliveries.total)} total` },
        { label: "Deliveries failed", value: formatCount(deliveries.failed), hint: "Check delivery history" }
    ];
}

export default function DashboardPage() {
    const { user } = useAuth();
    const summary = useApiData(signal => automationApi.getAnalyticsSummary(signal), "dashboard-summary");
    const recent = useApiData(signal => automationApi.listExecutions({ limit: 5 }, signal), "dashboard-executions");
    const data = summary.data;

    return (
        <section className={styles.page}>
            <PageHeader
                title={user?.name ? `Welcome back, ${user.name}` : "Dashboard"}
                description={data ? SCOPE_LABEL[data.scope.level] : "Your workspace at a glance."}
            />

            {summary.loading && !data && <LoadingState message="Loading dashboard" />}
            {summary.error && <ErrorState message={summary.error} onRetry={summary.reload} />}

            {data && (
                <>
                    <div className={styles.tiles}>
                        {tilesFor(data).map(tile => (
                            <MetricTile key={tile.label} label={tile.label} value={tile.value} hint={tile.hint} />
                        ))}
                    </div>

                    <Card
                        title="Automation results"
                        description={`${formatCount(data.executedActions.total)} real executions, ${formatCount(data.simulatedActions.total)} simulated`}
                        actions={<Link href={ROUTES.ANALYTICS}>View analytics</Link>}
                    >
                        <CountChart counts={data.executedActions.byStatus} label="Execution results" colorByStatus />
                    </Card>
                </>
            )}

            <Card
                title="Recent executions"
                actions={<Link href={ROUTES.AUTOMATION_EXECUTIONS}>View all</Link>}
            >
                {recent.error ? (
                    <ErrorState message={recent.error} onRetry={recent.reload} />
                ) : (
                    <ExecutionsTable executions={recent.data ?? []} loading={recent.loading} />
                )}
            </Card>
        </section>
    );
}
