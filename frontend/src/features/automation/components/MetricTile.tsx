import { Card } from "@/components/ui";

import type { AnalyticsSummary } from "../api/automationTypes";

import styles from "./automation.module.css";

type Props = {
    label: string;
    // null means "not available": shown as a dash, never as zero.
    value: number | string | null;
    hint?: string;
};

export default function MetricTile({ label, value, hint }: Props) {
    return (
        <Card padding="md">
            <div className={styles.tile}>
                <span className={styles.tileLabel}>{label}</span>
                <span className={styles.tileValue}>{value === null ? "—" : value}</span>
                {hint && <span className={styles.tileHint}>{hint}</span>}
            </div>
        </Card>
    );
}

export function formatCount(value: number): string {
    return value.toLocaleString();
}

// Conversion rate is only meaningful with at least one lead.
export function conversionLabel(leads: AnalyticsSummary["business"]["leads"]): string | null {
    if (!leads) return null;
    if (leads.total === 0) return "No leads yet";

    return `${leads.conversionRate.toFixed(2)}%`;
}

export const SCOPE_LABEL: Record<AnalyticsSummary["scope"]["level"], string> = {
    PLATFORM: "Platform totals",
    OWN_RESOURCES: "Your records",
    ASSIGNED_CAMPAIGNS: "Your assigned campaigns"
};
