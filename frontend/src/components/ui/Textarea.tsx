"use client";

import {
    useId,
    type TextareaHTMLAttributes
} from "react";

import FormField, {
    getFieldDescription
} from "./FormField";

import styles from "./FormField.module.css";

export type TextareaProps =
    TextareaHTMLAttributes<HTMLTextAreaElement> & {
        label: string;
        error?: string;
        hint?: string;
    };

export default function Textarea({
    id,
    label,
    error,
    hint,
    rows = 4,
    required = false,
    className = "",
    "aria-describedby": describedBy,
    ...props
}: TextareaProps) {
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
            <textarea
                {...props}
                id={fieldId}
                rows={rows}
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
                className={[
                    styles.control,
                    styles.textarea,
                    className
                ].join(" ")}
            />
        </FormField>
    );
}