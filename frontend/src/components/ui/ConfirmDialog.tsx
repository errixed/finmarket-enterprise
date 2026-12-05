"use client";

import {
    useRef,
    useState
} from "react";

import { AlertTriangle } from "lucide-react";

import Modal from "./Modal";
import Button from "./Button";
import Alert from "./Alert";

import { getErrorMessage } from "@/api/errorUtils";

import styles from "./ConfirmDialog.module.css";

export type ConfirmDialogProps = {
    open: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: "danger" | "primary";
    pending?: boolean;
    onConfirm: () => void | Promise<void>;
    onClose: () => void;
};

export default function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    variant = "danger",
    pending = false,
    onConfirm,
    onClose
}: ConfirmDialogProps) {
    const submitting = useRef(false);

    const [internalPending, setInternalPending] =
        useState(false);

    const [error, setError] = useState("");

    const busy = pending || internalPending;

    function handleClose() {
        if (busy || submitting.current) {
            return;
        }

        setError("");
        onClose();
    }

    async function handleConfirm() {
        if (busy || submitting.current) {
            return;
        }

        submitting.current = true;
        setInternalPending(true);
        setError("");

        try {
            await onConfirm();
            onClose();
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            submitting.current = false;
            setInternalPending(false);
        }
    }

    return (
        <Modal
            open={open}
            title={title}
            size="sm"
            onClose={handleClose}
            closeDisabled={busy}
            closeOnBackdrop={false}
            footer={
                <>
                    <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={handleClose}
                        autoFocus
                    >
                        {cancelLabel}
                    </Button>

                    <Button
                        variant={variant}
                        loading={busy}
                        onClick={handleConfirm}
                    >
                        {confirmLabel}
                    </Button>
                </>
            }
        >
            <div className={styles.content}>
                <div className={styles.warning}>
                    <AlertTriangle
                        size={24}
                        aria-hidden="true"
                    />

                    <p>{description}</p>
                </div>

                {error && (
                    <Alert variant="error">
                        {error}
                    </Alert>
                )}
            </div>
        </Modal>
    );
}