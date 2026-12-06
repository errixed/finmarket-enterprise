"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
    Alert,
    Button,
    Card,
    ConfirmDialog,
    ErrorState,
    LoadingState,
    PageHeader,
    useToast
} from "@/components/ui";
import { useAuth } from "@/auth/AuthContext";
import { getErrorMessage } from "@/api/errorUtils";
import { ROUTES, routePaths } from "@/config/routes";
import { ROLES } from "@/types/auth";

import { automationApi } from "../api/automationApi";
import { humanize, isEmailAction } from "../api/automationTypes";
import { useApiData } from "../hooks/useApiData";
import { RuleStatusBadge, formatDateTime } from "../components/StatusBadges";
import ExecutionsTable from "../components/ExecutionsTable";

import styles from "../components/automation.module.css";

export default function AutomationDetailsPage({ id }: { id: string }) {
    const router = useRouter();
    const toast = useToast();
    const { hasRole } = useAuth();
    const [confirming, setConfirming] = useState(false);
    const [toggling, setToggling] = useState(false);
    const [toggleError, setToggleError] = useState<string | null>(null);

    const rule = useApiData(signal => automationApi.getRule(id, signal), id);
    const executions = useApiData(
        signal => automationApi.listExecutions({ automationRuleId: id, limit: 10 }, signal),
        `executions:${id}`
    );

    const isAdvisor = hasRole(ROLES.ADVISOR);
    // The backend re-checks this; the button only appears where it would work.
    const canToggle = Boolean(
        rule.data && (isAdvisor || (hasRole(ROLES.MARKETING_SPECIALIST) && rule.data.allowSpecialistToggle))
    );

    async function setEnabled(enabled: boolean) {
        setToggling(true);
        setToggleError(null);

        try {
            await automationApi.updateRule(id, { enabled });
            toast.success(enabled ? "Rule enabled" : "Rule disabled");
            rule.reload();
        } catch (error) {
            setToggleError(getErrorMessage(error));
        } finally {
            setToggling(false);
            setConfirming(false);
        }
    }

    const data = rule.data;

    return (
        <section className={styles.page}>
            <PageHeader
                title={data?.name ?? "Automation rule"}
                description={data?.description || undefined}
                backHref={ROUTES.AUTOMATIONS}
                backLabel="Back to automations"
                actions={data ? (
                    <>
                        {canToggle && (
                            <Button
                                variant="secondary"
                                loading={toggling}
                                onClick={() => (data.enabled ? setConfirming(true) : setEnabled(true))}
                            >
                                {data.enabled ? "Disable" : "Enable"}
                            </Button>
                        )}
                        {isAdvisor && (
                            <Button onClick={() => router.push(routePaths.automationEdit(id))}>Edit rule</Button>
                        )}
                    </>
                ) : undefined}
            />

            {rule.loading && !data && <LoadingState message="Loading rule" />}

            {rule.error && (
                <ErrorState
                    title={rule.status === 404 ? "Rule not found" : "The rule couldn't be loaded"}
                    message={rule.error}
                    onRetry={rule.status === 404 ? undefined : rule.reload}
                />
            )}

            {toggleError && <Alert variant="error" onDismiss={() => setToggleError(null)}>{toggleError}</Alert>}

            {hasRole(ROLES.ADMIN) && data && (
                <Alert variant="info" title="Read-only access">{"Administrators can't change automation rules."}</Alert>
            )}

            {data && (
                <>
                    <Card title="Settings">
                        <dl className={styles.details}>
                            <div><dt>Status</dt><dd><RuleStatusBadge enabled={data.enabled} /></dd></div>
                            <div><dt>Trigger</dt><dd>{humanize(data.trigger)}</dd></div>
                            <div><dt>Action</dt><dd>{humanize(data.action)}</dd></div>
                            <div>
                                <dt>Delay</dt>
                                <dd>{data.delayMinutes === 0 ? "Runs right away" : `${data.delayMinutes} minutes`}</dd>
                            </div>
                            <div>
                                <dt>Campaign</dt>
                                <dd className={data.campaignId ? styles.code : undefined}>{data.campaignId ?? "None"}</dd>
                            </div>
                            <div>
                                <dt>Specialists may switch on or off</dt>
                                <dd>{data.allowSpecialistToggle ? "Yes" : "No"}</dd>
                            </div>
                            <div><dt>Times run</dt><dd>{data.executionCount ?? 0}</dd></div>
                            <div><dt>Last run</dt><dd>{formatDateTime(data.lastExecutedAt)}</dd></div>
                            <div><dt>Updated</dt><dd>{formatDateTime(data.updatedAt)}</dd></div>
                        </dl>
                    </Card>

                    {isEmailAction(data.action) && (
                        <Card title="Email content">
                            <dl className={styles.details}>
                                <div><dt>Subject</dt><dd>{data.actionConfig?.subject || "Default subject"}</dd></div>
                                <div><dt>Body</dt><dd>{data.actionConfig?.body || "Default message"}</dd></div>
                            </dl>
                        </Card>
                    )}

                    <Card title="Recent executions" description="The 10 most recent events that matched this rule.">
                        {executions.error ? (
                            <ErrorState message={executions.error} onRetry={executions.reload} />
                        ) : (
                            <ExecutionsTable
                                executions={executions.data ?? []}
                                loading={executions.loading}
                                showRule={false}
                            />
                        )}
                    </Card>
                </>
            )}

            <ConfirmDialog
                open={confirming}
                title="Disable this rule?"
                description="Matching events won't run this rule until it's enabled again. Already scheduled executions will be skipped."
                confirmLabel="Disable rule"
                variant="danger"
                pending={toggling}
                onConfirm={() => setEnabled(false)}
                onClose={() => setConfirming(false)}
            />
        </section>
    );
}
