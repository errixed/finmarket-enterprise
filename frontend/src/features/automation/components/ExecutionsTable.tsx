"use client";

import Link from "next/link";

import { DataTable, type DataTableColumn } from "@/components/ui";
import { routePaths } from "@/config/routes";

import { humanize, type AutomationExecution } from "../api/automationTypes";
import { ExecutionStatusBadge, SourceBadge, formatDateTime } from "./StatusBadges";

import styles from "./automation.module.css";

// Only a few safe fields of the result are shown; it may carry ids of other
// modules but never contact details (the backend redacts those).
export function describeResult(execution: AutomationExecution): string {
    if (execution.status === "SIMULATED") return "Simulated only. Nothing was sent.";
    if (execution.status === "SKIPPED") return "Skipped: the rule was off or access changed.";
    if (execution.status === "UNCERTAIN") return "Outcome unknown. Not retried automatically.";
    if (execution.status === "PENDING") return `Runs ${formatDateTime(execution.scheduledFor)}.`;

    if (execution.error) {
        return typeof execution.error === "string"
            ? execution.error
            : String(execution.error.message ?? "Failed.");
    }

    const result = execution.result ?? {};

    if (result.deliveryJobId) {
        return typeof result.deliveryStatus === "string"
            ? `Delivery job ${humanize(result.deliveryStatus).toLowerCase()}.`
            : "Delivery job requested.";
    }
    if (result.notification === "RECORDED") return "Notification recorded.";

    return execution.status === "COMPLETED" ? "Completed." : "—";
}

type Props = {
    executions: readonly AutomationExecution[];
    loading?: boolean;
    showRule?: boolean;
    emptyDescription?: string;
};

export default function ExecutionsTable({ executions, loading, showRule = true, emptyDescription }: Props) {
    const columns: DataTableColumn<AutomationExecution>[] = [
        ...(showRule ? [{
            key: "rule",
            header: "Rule",
            render: (row: AutomationExecution) => (
                <Link href={routePaths.automationDetails(row.automationRuleId)}>View rule</Link>
            )
        }] : []),
        {
            key: "trigger",
            header: "Event",
            render: row => (
                <div className={styles.cellStack}>
                    {humanize(row.trigger)}
                    <span className={styles.code}>{row.eventId}</span>
                </div>
            )
        },
        { key: "action", header: "Action", render: row => humanize(row.action) },
        { key: "scheduledFor", header: "Scheduled", render: row => formatDateTime(row.scheduledFor) },
        {
            key: "status",
            header: "Status",
            render: row => (
                <div className={styles.cellStack}>
                    <ExecutionStatusBadge status={row.status} />
                    <SourceBadge simulated={row.simulated} />
                </div>
            )
        },
        { key: "attempts", header: "Attempts", align: "right", render: row => row.attemptCount },
        { key: "result", header: "Result", render: row => describeResult(row) }
    ];

    return (
        <DataTable
            ariaLabel="Automation executions"
            columns={columns}
            data={executions}
            getRowId={row => row._id}
            loading={loading}
            emptyTitle="No executions yet"
            emptyDescription={emptyDescription ?? "Executions appear when an event matches an enabled rule."}
        />
    );
}
