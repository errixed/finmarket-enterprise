"use client";

import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";

import { EmptyState } from "@/components/ui";
import { CHART_COLORS, CHART_PALETTE, CHART_THEME } from "@/config/chartTheme";

import { humanize, type CountMap } from "../api/automationTypes";

import styles from "./automation.module.css";

const STATUS_COLORS: Record<string, string> = {
    COMPLETED: CHART_COLORS.success,
    PROCESSED: CHART_COLORS.success,
    SENT: CHART_COLORS.success,
    FAILED: CHART_COLORS.danger,
    UNCERTAIN: CHART_COLORS.warning,
    SKIPPED: CHART_COLORS.neutral,
    SIMULATED: CHART_COLORS.neutral
};

type Props = {
    counts: CountMap;
    label: string;
    colorByStatus?: boolean;
};

// Horizontal bar chart of a { KEY: count } map. Labels are written out on
// the axis, so the chart never relies on colour alone.
export default function CountChart({ counts, label, colorByStatus = false }: Props) {
    const data = Object.entries(counts)
        .filter(([, count]) => count > 0)
        .map(([key, count]) => ({ key, name: humanize(key), count }))
        .sort((a, b) => b.count - a.count);

    if (data.length === 0) {
        return <EmptyState title="No data yet" description={`${label} will appear here once there's activity.`} />;
    }

    return (
        <div className={styles.chart} role="img" aria-label={`${label}: ${data.map(item => `${item.name} ${item.count}`).join(", ")}`}>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical" margin={CHART_THEME.margin}>
                    <CartesianGrid strokeDasharray={CHART_THEME.gridDashArray} stroke={CHART_COLORS.grid} horizontal={false} />
                    <XAxis type="number" allowDecimals={false} stroke={CHART_THEME.axis.stroke} fontSize={CHART_THEME.axis.fontSize} />
                    <YAxis type="category" dataKey="name" width={150} stroke={CHART_THEME.axis.stroke} fontSize={CHART_THEME.axis.fontSize} />
                    <Tooltip contentStyle={CHART_THEME.tooltip} />
                    <Bar dataKey="count" name="Count" radius={[0, 4, 4, 0]}>
                        {data.map((item, index) => (
                            <Cell
                                key={item.key}
                                fill={colorByStatus
                                    ? STATUS_COLORS[item.key] ?? CHART_COLORS.primary
                                    : CHART_PALETTE[index % CHART_PALETTE.length]}
                            />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
