"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode
} from "react";

import Alert, {
    type AlertVariant
} from "./Alert";

import styles from "./ToastProvider.module.css";

export type ToastInput = {
    message: string;
    title?: string;
    variant?: AlertVariant;
    duration?: number;
};

type ToastRecord = ToastInput & {
    id: number;
};

type ToastContextValue = {
    showToast: (toast: ToastInput) => number;
    dismissToast: (id: number) => void;
    clearToasts: () => void;
    success: (message: string) => void;
    error: (message: string) => void;
    warning: (message: string) => void;
    info: (message: string) => void;
};

const ToastContext =
    createContext<ToastContextValue | null>(null);

export default function ToastProvider({
    children
}: {
    children: ReactNode;
}) {
    const [toasts, setToasts] =
        useState<ToastRecord[]>([]);

    const nextId = useRef(0);

    const timers = useRef(
        new Map<
            number,
            ReturnType<typeof setTimeout>
        >()
    );

    const dismissToast = useCallback((id: number) => {
        const timer = timers.current.get(id);

        if (timer !== undefined) {
            clearTimeout(timer);
            timers.current.delete(id);
        }

        setToasts(previous =>
            previous.filter(toast => toast.id !== id)
        );
    }, []);

    const clearToasts = useCallback(() => {
        timers.current.forEach(timer => {
            clearTimeout(timer);
        });

        timers.current.clear();

        setToasts([]);
    }, []);

    const showToast = useCallback(
        (input: ToastInput) => {
            const id = ++nextId.current;

            const toast: ToastRecord = {
                ...input,
                id,
                variant: input.variant ?? "info"
            };

            setToasts(previous => [
                ...previous,
                toast
            ]);

            const duration =
                input.duration ??
                (toast.variant === "error" ? 0 : 5000);

            if (duration > 0) {
                const timer = setTimeout(() => {
                    dismissToast(id);
                }, duration);

                timers.current.set(id, timer);
            }

            return id;
        },
        [dismissToast]
    );

    useEffect(() => {
        const activeTimers = timers.current;

        return () => {
            activeTimers.forEach(timer => {
                clearTimeout(timer);
            });

            activeTimers.clear();
        };
    }, []);

    const value = useMemo<ToastContextValue>(
        () => ({
            showToast,
            dismissToast,
            clearToasts,

            success: message => {
                showToast({
                    message,
                    variant: "success"
                });
            },

            error: message => {
                showToast({
                    message,
                    variant: "error"
                });
            },

            warning: message => {
                showToast({
                    message,
                    variant: "warning"
                });
            },

            info: message => {
                showToast({
                    message,
                    variant: "info"
                });
            }
        }),
        [
            showToast,
            dismissToast,
            clearToasts
        ]
    );

    return (
        <ToastContext.Provider value={value}>
            {children}

            <div
                className={styles.container}
                aria-label="Notifications"
            >
                {toasts.map(toast => (
                    <div
                        key={toast.id}
                        className={styles.toast}
                    >
                        <Alert
                            variant={toast.variant}
                            title={toast.title}
                            onDismiss={() => {
                                dismissToast(toast.id);
                            }}
                        >
                            {toast.message}
                        </Alert>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast(): ToastContextValue {
    const context = useContext(ToastContext);

    if (!context) {
        throw new Error(
            "useToast must be used within ToastProvider."
        );
    }

    return context;
}