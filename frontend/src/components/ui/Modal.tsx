"use client";

import {
    useEffect,
    useId,
    useRef,
    type ReactNode
} from "react";

import { X } from "lucide-react";

import styles from "./Modal.module.css";

export type ModalProps = {
    open: boolean;
    title: string;
    description?: string;
    children: ReactNode;
    footer?: ReactNode;
    onClose: () => void;
    size?: "sm" | "md" | "lg" | "xl";
    closeDisabled?: boolean;
    closeOnBackdrop?: boolean;
};

export default function Modal({
    open,
    title,
    description,
    children,
    footer,
    onClose,
    size = "md",
    closeDisabled = false,
    closeOnBackdrop = true
}: ModalProps) {
    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) {
            return;
        }

        if (!open) {
            if (dialog.open) {
                dialog.close();
            }

            return;
        }

        if (!dialog.open) {
            dialog.showModal();
        }

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        return () => {
            if (dialog.open) {
                dialog.close();
            }

            document.body.style.overflow =
                previousOverflow;
        };
    }, [open]);

    return (
        <dialog
            ref={dialogRef}
            className={`${styles.dialog} ${styles[size]}`}
            aria-labelledby={titleId}
            aria-describedby={
                description ? descriptionId : undefined
            }
            onCancel={event => {
                event.preventDefault();

                if (!closeDisabled) {
                    onClose();
                }
            }}
            onClick={event => {
                if (
                    event.target === event.currentTarget &&
                    closeOnBackdrop &&
                    !closeDisabled
                ) {
                    const bounds =
                        event.currentTarget.getBoundingClientRect();

                    const outside =
                        event.clientX < bounds.left ||
                        event.clientX > bounds.right ||
                        event.clientY < bounds.top ||
                        event.clientY > bounds.bottom;

                    if (outside) {
                        onClose();
                    }
                }
            }}
        >
            <div className={styles.container}>
                <header className={styles.header}>
                    <div className={styles.heading}>
                        <h2 id={titleId}>
                            {title}
                        </h2>

                        {description && (
                            <p id={descriptionId}>
                                {description}
                            </p>
                        )}
                    </div>

                    <button
                        type="button"
                        className={styles.close}
                        aria-label="Close dialog"
                        disabled={closeDisabled}
                        onClick={onClose}
                    >
                        <X size={20} />
                    </button>
                </header>

                <div className={styles.body}>
                    {open && children}
                </div>

                {footer && (
                    <footer className={styles.footer}>
                        {open && footer}
                    </footer>
                )}
            </div>
        </dialog>
    );
}