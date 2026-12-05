import styles from "./StatusBadge.module.css";

export type StatusVariant =
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "neutral";

export type StatusBadgeProps = {
    status: string;
    label?: string;
    variant?: StatusVariant;
};

const STATUS_VARIANTS: Record<
    string,
    StatusVariant
> = {
    ACTIVE: "success",
    ACCEPTED: "success",
    APPROVED: "success",
    SENT: "success",
    DELIVERED: "success",
    COMPLETED: "success",
    SUCCESS: "success",
    SUCCEEDED: "success",
    ENABLED: "success",
    CONVERTED: "success",
    CONSENTED: "success",

    PENDING: "warning",
    INVITED: "warning",
    QUEUED: "warning",
    RETRYING: "warning",

    FAILED: "danger",
    ERROR: "danger",
    REJECTED: "danger",
    DECLINED: "danger",
    REVOKED: "danger",
    UNSUBSCRIBED: "danger",

    NEW: "info",
    CONTACTED: "info",
    QUALIFIED: "info",
    SCHEDULED: "info",
    PROCESSING: "info",
    RUNNING: "info",

    DRAFT: "neutral",
    INACTIVE: "neutral",
    DISABLED: "neutral",
    ARCHIVED: "neutral",
    CANCELLED: "neutral",
    CANCELED: "neutral",
    PAUSED: "neutral"
};

export default function StatusBadge({
    status,
    label,
    variant
}: StatusBadgeProps) {
    const normalized = status
        .trim()
        .replace(/[\s-]+/g, "_")
        .toUpperCase();

    const selectedVariant =
        variant ??
        STATUS_VARIANTS[normalized] ??
        "neutral";

    const displayLabel =
        label ??
        normalized
            .toLowerCase()
            .split("_")
            .filter(Boolean)
            .map(word =>
                word.charAt(0).toUpperCase() +
                word.slice(1)
            )
            .join(" ");

    return (
        <span
            className={[
                styles.badge,
                styles[selectedVariant]
            ].join(" ")}
        >
            <span
                className={styles.dot}
                aria-hidden="true"
            />

            {displayLabel}
        </span>
    );
}