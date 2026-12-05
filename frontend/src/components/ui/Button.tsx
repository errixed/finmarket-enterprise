"use client";

import type {
    ButtonHTMLAttributes,
    ReactNode
} from "react";

import { LoaderCircle } from "lucide-react";

import styles from "./Button.module.css";

export type ButtonProps =
    ButtonHTMLAttributes<HTMLButtonElement> & {
        variant?: "primary" | "secondary" | "danger" | "ghost";
        size?: "sm" | "md" | "lg";
        loading?: boolean;
        fullWidth?: boolean;
        icon?: ReactNode;
        children: ReactNode;
    };

export default function Button({
    variant = "primary",
    size = "md",
    loading = false,
    fullWidth = false,
    disabled = false,
    type = "button",
    icon,
    children,
    className = "",
    ...props
}: ButtonProps) {
    const classes = [
        styles.button,
        styles[variant],
        styles[size],
        fullWidth ? styles.fullWidth : "",
        className
    ].filter(Boolean).join(" ");

    return (
        <button
            {...props}
            type={type}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={classes}
        >
            {loading ? (
                <LoaderCircle
                    size={18}
                    className={styles.spinner}
                    aria-hidden="true"
                />
            ) : icon}

            {children}
        </button>
    );
}