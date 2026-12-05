"use client";

import {
    useId,
    type SelectHTMLAttributes
} from "react";

import FormField, {
    getFieldDescription
} from "./FormField";

import styles from "./FormField.module.css";

export type SelectOption = {
    value: string;
    label: string;
    disabled?: boolean;
};

export type SelectProps =
    Omit<
        SelectHTMLAttributes<HTMLSelectElement>,
        "children"
    > & {
        label: string;
        options: readonly SelectOption[];
        placeholder?: string;
        error?: string;
        hint?: string;
    };

export default function Select({
    id,
    label,
    options,
    placeholder,
    error,
    hint,
    required = false,
    className = "",
    "aria-describedby": describedBy,
    ...props
}: SelectProps) {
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
            <select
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
                className={[
                    styles.control,
                    styles.select,
                    className
                ].join(" ")}
            >
                {placeholder && (
                    <option
                        value=""
                        disabled={required}
                    >
                        {placeholder}
                    </option>
                )}

                {options.map(option => (
                    <option
                        key={option.value}
                        value={option.value}
                        disabled={option.disabled}
                    >
                        {option.label}
                    </option>
                ))}
            </select>
        </FormField>
    );
}