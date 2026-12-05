"use client";

import {
    useState,
    type FormEvent
} from "react";

import { useRouter } from "next/navigation";

import {
    Alert,
    Button,
    Card,
    ConfirmDialog,
    Input,
    PageHeader
} from "@/components/ui";

import { useAuth } from "@/auth/AuthContext";
import { ROUTES } from "@/config/routes";

import { identityApi } from "../api/identityApi";

import {
    validatePassword,
    validateConfirmation
} from "../utils/validation";

import styles from "./IdentityPages.module.css";

export default function SecurityPage() {
    const router = useRouter();
    const { logout } = useAuth();

    const [currentPassword, setCurrentPassword] =
        useState("");

    const [newPassword, setNewPassword] =
        useState("");

    const [confirmation, setConfirmation] =
        useState("");

    const [confirmOpen, setConfirmOpen] =
        useState(false);

    const [errors, setErrors] =
        useState<Record<string, string>>({});

    function reset() {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmation("");
        setErrors({});
    }

    function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        const validation = {
            currentPassword: currentPassword
                ? ""
                : "Current password is required.",

            newPassword:
                currentPassword === newPassword
                    ? "New password must differ from your current password."
                    : validatePassword(newPassword),

            confirmation: validateConfirmation(
                newPassword,
                confirmation
            )
        };

        setErrors(validation);

        if (!Object.values(validation).some(Boolean)) {
            setConfirmOpen(true);
        }
    }

    async function changePassword() {
        await identityApi.changePassword({
            currentPassword,
            newPassword
        });

        reset();

        logout();

        router.replace(
            `${ROUTES.LOGIN}?passwordChanged=true`
        );
    }

    return (
        <div className={styles.page}>
            <PageHeader
                title="Security Settings"
                description="Manage your account password."
                backHref={ROUTES.ACCOUNT}
            />

            <Alert variant="info">
                Changing your password invalidates existing
                authentication tokens. You will be required
                to sign in again.
            </Alert>

            <Card title="Change password">
                <form
                    className={styles.form}
                    onSubmit={handleSubmit}
                    noValidate
                >
                    <Input
                        label="Current password"
                        type="password"
                        autoComplete="current-password"
                        value={currentPassword}
                        required
                        error={errors.currentPassword}
                        disabled={confirmOpen}
                        onChange={event =>
                            setCurrentPassword(event.target.value)
                        }
                    />

                    <Input
                        label="New password"
                        type="password"
                        autoComplete="new-password"
                        value={newPassword}
                        required
                        hint="At least 8 characters."
                        error={errors.newPassword}
                        disabled={confirmOpen}
                        onChange={event =>
                            setNewPassword(event.target.value)
                        }
                    />

                    <Input
                        label="Confirm new password"
                        type="password"
                        autoComplete="new-password"
                        value={confirmation}
                        required
                        error={errors.confirmation}
                        disabled={confirmOpen}
                        onChange={event =>
                            setConfirmation(event.target.value)
                        }
                    />

                    <div className={styles.actions}>
                        <Button
                            variant="secondary"
                            onClick={reset}
                            disabled={confirmOpen}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={confirmOpen}
                        >
                            Change password
                        </Button>
                    </div>
                </form>
            </Card>

            <ConfirmDialog
                open={confirmOpen}
                title="Change your password?"
                description="Existing authentication tokens will become invalid. You must sign in again using your new password."
                confirmLabel="Change password"
                variant="primary"
                onConfirm={changePassword}
                onClose={() => setConfirmOpen(false)}
            />
        </div>
    );
}