"use client";

import {
    useId,
    type InputHTMLAttributes
} from "react";

import FormField, {
    getFieldDescription
} from "./FormField";

import styles from "./FormField.module.css";

export type InputProps =
    InputHTMLAttributes<HTMLInputElement> & {
        label: string;
        error?: string;
        hint?: string;
    };

export default function Input({
    id,
    label,
    error,
    hint,
    required = false,
    className = "",
    "aria-describedby": describedBy,
    ...props
}: InputProps) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;

    return (
        <FormField
            id={fieldId}
            label={label}
            required={required}
            error={error}
            hint={hint}
        >
            <input
                {...props}
                id={fieldId}
                required={required}
                aria-invalid={
                    error ? true : props["aria-invalid"]
                }
                aria-describedby={getFieldDescription(
                    fieldId,
                    error,
                    hint,
                    describedBy
                )}
                className={`${styles.control} ${className}`}
            />
        </FormField>
    );
}