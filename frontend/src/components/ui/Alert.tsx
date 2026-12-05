"use client";

import type { ReactNode } from "react";

import {
    AlertCircle,
    AlertTriangle,
    CheckCircle2,
    Info,
    X
} from "lucide-react";

import styles from "./Alert.module.css";

export type AlertVariant =
    | "success"
    | "error"
    | "warning"
    | "info";

export type AlertProps = {
    variant?: AlertVariant;
    title?: string;
    children: ReactNode;
    onDismiss?: () => void;
};

const ICONS = {
    success: CheckCircle2,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info
};

export default function Alert({
    variant = "info",
    title,
    children,
    onDismiss
}: AlertProps) {
    const Icon = ICONS[variant];

    return (
        <div
            role={
                variant === "error" ||
                variant === "warning"
                    ? "alert"
                    : "status"
            }
            className={[
                styles.alert,
                styles[variant]
            ].join(" ")}
        >
            <Icon
                size={20}
                className={styles.icon}
                aria-hidden="true"
            />

            <div className={styles.content}>
                {title && (
                    <strong>{title}</strong>
                )}

                <div>{children}</div>
            </div>

            {onDismiss && (
                <button
                    type="button"
                    className={styles.dismiss}
                    aria-label="Dismiss notification"
                    onClick={onDismiss}
                >
                    <X size={18} />
                </button>
            )}
        </div>
    );
}