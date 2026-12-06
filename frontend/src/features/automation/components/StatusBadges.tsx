import { StatusBadge } from "@/components/ui";

import {
    EXECUTION_STATUS_LABEL,
    EXECUTION_STATUS_VARIANT,
    PROCESSING_STATUS_VARIANT,
    humanize,
    type ExecutionStatus,
    type ProcessingStatus
} from "../api/automationTypes";

// Status is always written out as text; colour only reinforces it.

export function RuleStatusBadge({ enabled }: { enabled: boolean }) {
    return (
        <StatusBadge
            status={enabled ? "ENABLED" : "DISABLED"}
            label={enabled ? "Enabled" : "Disabled"}
            variant={enabled ? "success" : "neutral"}
        />
    );
}

export function ExecutionStatusBadge({ status }: { status: ExecutionStatus }) {
    return (
        <StatusBadge
            status={status}
            label={EXECUTION_STATUS_LABEL[status] ?? humanize(status)}
            variant={EXECUTION_STATUS_VARIANT[status] ?? "neutral"}
        />
    );
}

export function ProcessingStatusBadge({ status }: { status: ProcessingStatus }) {
    return (
        <StatusBadge
            status={status}
            label={humanize(status)}
            variant={PROCESSING_STATUS_VARIANT[status] ?? "neutral"}
        />
    );
}

export function SourceBadge({ simulated }: { simulated: boolean }) {
    return simulated ? (
        <StatusBadge status="SIMULATION" label="Simulated" variant="warning" />
    ) : (
        <StatusBadge status="INTERNAL" label="Real event" variant="info" />
    );
}

export function formatDateTime(value: string | null | undefined): string {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
