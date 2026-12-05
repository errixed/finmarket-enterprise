import { LoaderCircle } from "lucide-react";

import styles from "./FeedbackState.module.css";

export type LoadingStateProps = {
    message?: string;
    compact?: boolean;
};

export default function LoadingState({
    message = "Loading...",
    compact = false
}: LoadingStateProps) {
    return (
        <div
            role="status"
            aria-live="polite"
            className={[
                styles.container,
                compact ? styles.compact : ""
            ].join(" ")}
        >
            <LoaderCircle
                size={32}
                className={styles.spinner}
                aria-hidden="true"
            />

            <p className={styles.description}>
                {message}
            </p>
        </div>
    );
}