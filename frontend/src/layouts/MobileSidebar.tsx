"use client";

import {
    useEffect,
    useRef
} from "react";

import { X } from "lucide-react";

import Sidebar from "./Sidebar";

import styles from "./MobileSidebar.module.css";

type MobileSidebarProps = {
    open: boolean;
    onClose: () => void;
};

export default function MobileSidebar({
    open,
    onClose
}: MobileSidebarProps) {
    const dialogRef =
        useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog || !open) {
            return;
        }

        dialog.showModal();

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

    useEffect(() => {
        if (!open) {
            return;
        }

        const media = window.matchMedia(
            "(min-width: 1025px)"
        );

        function handleResize() {
            if (media.matches) {
                onClose();
            }
        }

        handleResize();

        media.addEventListener(
            "change",
            handleResize
        );

        return () => {
            media.removeEventListener(
                "change",
                handleResize
            );
        };
    }, [open, onClose]);

    return (
        <dialog
            ref={dialogRef}
            className={styles.dialog}
            aria-label="Mobile navigation"
            onCancel={event => {
                event.preventDefault();
                onClose();
            }}
            onClick={event => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            {open && (
                <div className={styles.content}>
                    <div className={styles.controls}>
                        <button
                            type="button"
                            aria-label="Close navigation"
                            className={styles.close}
                            onClick={onClose}
                        >
                            <X size={22} />
                        </button>
                    </div>

                    <Sidebar onNavigate={onClose} />
                </div>
            )}
        </dialog>
    );
}