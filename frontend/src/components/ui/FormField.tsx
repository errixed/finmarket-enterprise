import type { ReactNode } from "react";

import styles from "./FormField.module.css";

export type FormFieldProps = {
    id: string;
    label: string;
    required?: boolean;
    error?: string;
    hint?: string;
    children: ReactNode;
};

export function getFieldDescription(
    id: string,
    error?: string,
    hint?: string,
    additionalDescription?: string
): string | undefined {
    return [
        additionalDescription,
        hint ? `${id}-hint` : "",
        error ? `${id}-error` : ""
    ].filter(Boolean).join(" ") || undefined;
}

export default function FormField({
    id,
    label,
    required = false,
    error,
    hint,
    children
}: FormFieldProps) {
    return (
        <div className={styles.field}>
            <label
                htmlFor={id}
                className={styles.label}
            >
                {label}

                {required && (
                    <span
                        className={styles.required}
                        aria-hidden="true"
                    >
                        *
                    </span>
                )}
            </label>

            {children}

            {hint && (
                <span
                    id={`${id}-hint`}
                    className={styles.hint}
                >
                    {hint}
                </span>
            )}

            {error && (
                <span
                    id={`${id}-error`}
                    className={styles.error}
                    role="alert"
                >
                    {error}
                </span>
            )}
        </div>
    );
}