const EMPTY_VALUE = "—";

export function formatDate(
    value: string | Date | null | undefined
): string {
    if (!value) {
        return EMPTY_VALUE;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return EMPTY_VALUE;
    }

    return new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "UTC"
    }).format(date);
}

export function formatDateTime(
    value: string | Date | null | undefined,
    timeZone = "America/Toronto"
): string {
    if (!value) {
        return EMPTY_VALUE;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return EMPTY_VALUE;
    }

    return new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone,
        timeZoneName: "short"
    }).format(date);
}

export function formatNumber(
    value: number | null | undefined,
    maximumFractionDigits = 2
): string {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value)
    ) {
        return EMPTY_VALUE;
    }

    return new Intl.NumberFormat("en-CA", {
        maximumFractionDigits
    }).format(value);
}

export function formatCurrency(
    value: number | null | undefined,
    currency = "CAD"
): string {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value)
    ) {
        return EMPTY_VALUE;
    }

    return new Intl.NumberFormat("en-CA", {
        style: "currency",
        currency
    }).format(value);
}

export function formatPercentage(
    value: number | null | undefined,
    maximumFractionDigits = 1
): string {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value)
    ) {
        return EMPTY_VALUE;
    }

    return new Intl.NumberFormat("en-CA", {
        style: "percent",
        maximumFractionDigits
    }).format(value);
}

export function formatLabel(
    value: string | null | undefined
): string {
    if (!value?.trim()) {
        return EMPTY_VALUE;
    }

    return value
        .trim()
        .toLowerCase()
        .split(/[\s_-]+/)
        .map(word =>
            word.charAt(0).toUpperCase() +
            word.slice(1)
        )
        .join(" ");
}

export function getInitials(
    name: string
): string {
    const parts = name
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (parts.length === 0) {
        return "?";
    }

    if (parts.length === 1) {
        return parts[0]
            .slice(0, 2)
            .toUpperCase();
    }

    return (
        parts[0].charAt(0) +
        parts[parts.length - 1].charAt(0)
    ).toUpperCase();
}