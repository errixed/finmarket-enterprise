import type { ReactNode } from "react";

import { Inbox } from "lucide-react";

import styles from "./FeedbackState.module.css";

export type EmptyStateProps = {
    title?: string;
    description?: string;
    icon?: ReactNode;
    action?: ReactNode;
};

export default function EmptyState({
    title = "No records found",
    description = "There are no records to display.",
    icon,
    action
}: EmptyStateProps) {
    return (
        <div className={styles.container}>
            <div className={styles.icon}>
                {icon ?? <Inbox size={24} />}
            </div>

            <h3 className={styles.title}>
                {title}
            </h3>

            <p className={styles.description}>
                {description}
            </p>

            {action && (
                <div className={styles.actions}>
                    {action}
                </div>
            )}
        </div>
    );
}