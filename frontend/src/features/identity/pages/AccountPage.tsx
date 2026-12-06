"use client";

import {
    useState,
    type FormEvent
} from "react";

import Link from "next/link";

import {
    Alert,
    Button,
    Card,
    Input,
    PageHeader,
    StatusBadge,
    useToast
} from "@/components/ui";

import { useAuth } from "@/auth/AuthContext";
import { ROUTES } from "@/config/routes";
import { getRoleLabel } from "@/config/roleLabels";
import { formatDateTime } from "@/utils/formatters";

import type {
    User,
    AccountUpdateInput
} from "@/types/auth";

import { identityApi } from "../api/identityApi";
import { useIdentityMutation } from "../hooks/useIdentityMutation";

import {
    validateName,
    validateEmail
} from "../utils/validation";

import styles from "./IdentityPages.module.css";

function AccountForm({ user }: { user: User }) {
    const { refreshUser } = useAuth();
    const toast = useToast();
    const mutation = useIdentityMutation();

    const [name, setName] = useState(user.name);
    const [email, setEmail] = useState(user.email);

    const [currentPassword, setCurrentPassword] =
        useState("");

    const [baseline, setBaseline] = useState(user);

    const [errors, setErrors] =
        useState<Record<string, string>>({});

    const emailChanged =
        email.trim().toLowerCase() !== baseline.email;

    const nameChanged =
        name.trim() !== baseline.name;

    function reset() {
        setName(baseline.name);
        setEmail(baseline.email);
        setCurrentPassword("");
        setErrors({});
        mutation.clearError();
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!emailChanged && !nameChanged) {
            return;
        }

        const validation = {
            name: validateName(name),
            email: validateEmail(email),
            currentPassword:
                emailChanged && !currentPassword
                    ? "Current password is required."
                    : ""
        };

        setErrors(validation);

        if (Object.values(validation).some(Boolean)) {
            return;
        }

        const input: AccountUpdateInput = {};

        if (nameChanged) {
            input.name = name.trim();
        }

        if (emailChanged) {
            input.email = email.trim().toLowerCase();
            input.currentPassword = currentPassword;
        }

        await mutation.execute(async () => {
            const response =
                await identityApi.updateAccount(input);

            const updated = response.data.user;

            setBaseline(updated);
            setName(updated.name);
            setEmail(updated.email);
            setCurrentPassword("");

            await refreshUser();

            toast.success("Account information updated.");
        });
    }

    return (
        <div className={styles.page}>
            <PageHeader
                title="My Account"
                description="Manage your personal account information."
            />

            <Card title="Account overview">
                <dl className={styles.summaryGrid}>
                    <div className={styles.summaryItem}>
                        <dt>Role</dt>
                        <dd>{getRoleLabel(baseline.role)}</dd>
                    </div>

                    <div className={styles.summaryItem}>
                        <dt>Status</dt>

                        <dd>
                            <StatusBadge
                                status={
                                    baseline.isActive
                                        ? "ACTIVE"
                                        : "INACTIVE"
                                }
                            />
                        </dd>
                    </div>

                    <div className={styles.summaryItem}>
                        <dt>Member since</dt>
                        <dd>
                            {formatDateTime(baseline.createdAt)}
                        </dd>
                    </div>
                </dl>
            </Card>

            <Card
                title="Personal information"
                description="Your email address is used to sign in."
            >
                <form
                    className={styles.form}
                    onSubmit={handleSubmit}
                    noValidate
                >
                    {mutation.error && (
                        <Alert variant="error">
                            {mutation.error}
                        </Alert>
                    )}

                    <div className={styles.fieldGrid}>
                        <Input
                            label="Full name"
                            value={name}
                            required
                            maxLength={100}
                            error={errors.name}
                            disabled={mutation.pending}
                            onChange={event =>
                                setName(event.target.value)
                            }
                        />

                        <Input
                            label="Email address"
                            type="email"
                            value={email}
                            required
                            error={errors.email}
                            disabled={mutation.pending}
                            onChange={event =>
                                setEmail(event.target.value)
                            }
                        />
                    </div>

                    {emailChanged && (
                        <Input
                            label="Current password"
                            type="password"
                            autoComplete="current-password"
                            value={currentPassword}
                            required
                            error={errors.currentPassword}
                            disabled={mutation.pending}
                            hint="Required to change your email address."
                            onChange={event =>
                                setCurrentPassword(
                                    event.target.value
                                )
                            }
                        />
                    )}

                    <div className={styles.actions}>
                        <Button
                            variant="secondary"
                            disabled={mutation.pending}
                            onClick={reset}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            loading={mutation.pending}
                            disabled={!emailChanged && !nameChanged}
                        >
                            Save changes
                        </Button>
                    </div>
                </form>
            </Card>

            <Card
                title="Account security"
                description="Manage your account password."
            >
                <Link
                    href={ROUTES.ACCOUNT_SECURITY}
                    className={styles.link}
                >
                    Security settings
                </Link>
            </Card>
        </div>
    );
}

export default function AccountPage() {
    const { user } = useAuth();

    if (!user) {
        return null;
    }

    return (
        <AccountForm
            key={user.id}
            user={user}
        />
    );
}