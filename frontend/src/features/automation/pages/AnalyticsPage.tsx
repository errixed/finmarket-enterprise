"use client";

import { Alert, Button, Card, ErrorState, LoadingState, PageHeader } from "@/components/ui";

import { automationApi } from "../api/automationApi";
import { useApiData } from "../hooks/useApiData";
import CountChart from "../components/CountChart";
import MetricTile, { SCOPE_LABEL, conversionLabel, formatCount } from "../components/MetricTile";
import { formatDateTime } from "../components/StatusBadges";

import styles from "../components/automation.module.css";

export default function AnalyticsPage() {
    const summary = useApiData(signal => automationApi.getAnalyticsSummary(signal), "analytics");
    const data = summary.data;

    return (
        <section className={styles.page}>
            <PageHeader
                title="Analytics"
                description={data
                    ? `${SCOPE_LABEL[data.scope.level]} · updated ${formatDateTime(data.generatedAt)}`
                    : "Automation and business metrics for the records you can access."}
                actions={<Button variant="secondary" onClick={summary.reload} loading={summary.loading && Boolean(data)}>Refresh</Button>}
            />

            {summary.loading && !data && <LoadingState message="Loading analytics" />}
            {summary.error && <ErrorState message={summary.error} onRetry={summary.reload} />}

            {data && (
                <>
                    {data.business.leads === null && (
                        <Alert variant="info" title="Lead metrics aren't shown">
                            {"Lead data belongs to advisors, so it isn't included for assigned campaigns."}
                        </Alert>
                    )}

                    <div className={styles.tiles}>
                        <MetricTile
                            label="Leads"
                            value={data.business.leads ? formatCount(data.business.leads.total) : null}
                            hint={data.business.leads ? `${formatCount(data.business.leads.converted)} converted` : "Not available"}
                        />
                        <MetricTile
                            label="Conversion rate"
                            value={conversionLabel(data.business.leads)}
                            hint={data.business.leads
                                ? `${formatCount(data.business.leads.consultationRequests)} consultation requests`
                                : "Not available"}
                        />
                        <MetricTile
                            label="Active campaigns"
                            value={formatCount(data.business.campaigns.active)}
                            hint={`${formatCount(data.business.campaigns.total)} total, ${formatCount(data.business.campaigns.completed)} completed`}
                        />
                        <MetricTile
                            label="Deliveries sent"
                            value={formatCount(data.business.deliveries.sent)}
                            hint={`${formatCount(data.business.deliveries.failed)} failed of ${formatCount(data.business.deliveries.total)}`}
                        />
                        <MetricTile
                            label="Enabled rules"
                            value={formatCount(data.rules.enabled)}
                            hint={`${formatCount(data.rules.total)} total`}
                        />
                        <MetricTile
                            label="Events received"
                            value={formatCount(data.events.total)}
                            hint={`${formatCount(data.events.withMatchingRules)} matched a rule`}
                        />
                        <MetricTile label="Executed actions" value={formatCount(data.executedActions.total)} hint="Real events only" />
                        <MetricTile label="Simulated actions" value={formatCount(data.simulatedActions.total)} hint="Never sent" />
                    </div>

                    <div className={styles.grid2}>
                        <Card title="Execution results" description="Real executions by status.">
                            <CountChart counts={data.executedActions.byStatus} label="Execution results" colorByStatus />
                        </Card>
                        <Card title="Events by type">
                            <CountChart counts={data.events.byType} label="Events by type" />
                        </Card>
                        <Card title="Rules by trigger">
                            <CountChart counts={data.rules.byTrigger} label="Rules by trigger" />
                        </Card>
                        {data.business.leads ? (
                            <Card title="Leads by status">
                                <CountChart counts={data.business.leads.byStatus} label="Leads by status" />
                            </Card>
                        ) : (
                            <Card title="Deliveries by status">
                                <CountChart counts={data.business.deliveries.byStatus} label="Deliveries by status" colorByStatus />
                            </Card>
                        )}
                    </div>
                </>
            )}
        </section>
    );
}
