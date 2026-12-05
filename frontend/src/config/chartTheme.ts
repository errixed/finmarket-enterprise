export const CHART_COLORS = {
    primary: "#2563eb",
    secondary: "#14283f",
    success: "#15803d",
    warning: "#b45309",
    danger: "#dc2626",
    purple: "#7c3aed",
    cyan: "#0891b2",
    neutral: "#94a3b8",
    grid: "#e2e8f0",
    text: "#64748b"
} as const;

export const CHART_PALETTE = [
    CHART_COLORS.primary,
    CHART_COLORS.success,
    CHART_COLORS.warning,
    CHART_COLORS.purple,
    CHART_COLORS.cyan,
    CHART_COLORS.danger,
    CHART_COLORS.secondary,
    CHART_COLORS.neutral
] as const;

export const CHART_THEME = {
    fontSize: 12,
    gridDashArray: "3 3",

    axis: {
        stroke: CHART_COLORS.text,
        fontSize: 12
    },

    tooltip: {
        backgroundColor: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "8px",
        fontSize: "12px"
    },

    margin: {
        top: 16,
        right: 16,
        bottom: 8,
        left: 8
    }
} as const;