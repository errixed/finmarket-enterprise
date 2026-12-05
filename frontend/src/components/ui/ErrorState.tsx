"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

import Button from "./Button";

import styles from "./FeedbackState.module.css";

export type ErrorStateProps = {
    title?: string;
    message?: string;
    onRetry?: () => void;
    retrying?: boolean;
};

export default function ErrorState({
    title = "Unable to load data",
    message = "Please try again.",
    onRetry,
    retrying = false
}: ErrorStateProps) {
    return (
        <div
            className={styles.container}
            role="alert"
        >
            <div
                className={[
                    styles.icon,
                    styles.errorIcon
                ].join(" ")}
            >
                <AlertCircle size={24} />
            </div>

            <h3 className={styles.title}>
                {title}
            </h3>

            <p className={styles.description}>
                {message}
            </p>

            {onRetry && (
                <Button
                    variant="secondary"
                    icon={<RefreshCw size={16} />}
                    loading={retrying}
                    onClick={onRetry}
                >
                    Try again
                </Button>
            )}
        </div>
    );
}