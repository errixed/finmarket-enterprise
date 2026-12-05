import type {
    HTMLAttributes,
    ReactNode
} from "react";

import styles from "./Card.module.css";

export type CardProps =
    Omit<HTMLAttributes<HTMLElement>, "title"> & {
        title?: string;
        description?: string;
        actions?: ReactNode;
        footer?: ReactNode;
        children: ReactNode;
        padding?: "none" | "sm" | "md" | "lg";
    };

export default function Card({
    title,
    description,
    actions,
    footer,
    children,
    padding = "md",
    className = "",
    ...props
}: CardProps) {
    return (
        <section
            {...props}
            className={`${styles.card} ${className}`}
        >
            {(title || description || actions) && (
                <div className={styles.header}>
                    <div className={styles.heading}>
                        {title && <h2>{title}</h2>}

                        {description && (
                            <p>{description}</p>
                        )}
                    </div>

                    {actions && (
                        <div className={styles.actions}>
                            {actions}
                        </div>
                    )}
                </div>
            )}

            <div className={styles[padding]}>
                {children}
            </div>

            {footer && (
                <div className={styles.footer}>
                    {footer}
                </div>
            )}
        </section>
    );
}