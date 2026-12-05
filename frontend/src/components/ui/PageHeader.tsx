import type { ReactNode } from "react";

import Link from "next/link";

import { ArrowLeft } from "lucide-react";

import styles from "./PageHeader.module.css";

export type PageHeaderProps = {
    title: string;
    description?: string;
    actions?: ReactNode;
    backHref?: string;
    backLabel?: string;
};

export default function PageHeader({
    title,
    description,
    actions,
    backHref,
    backLabel = "Back"
}: PageHeaderProps) {
    return (
        <header className={styles.header}>
            <div className={styles.content}>
                {backHref && (
                    <Link
                        href={backHref}
                        className={styles.back}
                    >
                        <ArrowLeft size={16} />
                        {backLabel}
                    </Link>
                )}

                <h1 className={styles.title}>
                    {title}
                </h1>

                {description && (
                    <p className={styles.description}>
                        {description}
                    </p>
                )}
            </div>

            {actions && (
                <div className={styles.actions}>
                    {actions}
                </div>
            )}
        </header>
    );
}