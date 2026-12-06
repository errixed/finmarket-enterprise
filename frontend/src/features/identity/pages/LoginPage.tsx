"use client";

import {
    useState,
    useRef,
    type FormEvent
} from "react";

import Link from "next/link";

import {
    Eye,
    EyeOff,
    LogIn
} from "lucide-react";

import { useAuth } from "@/auth/AuthContext";

import {
    getErrorMessage,
    isRequestCancelled
} from "@/api/errorUtils";

import {
    Alert,
    Button,
    Input
} from "@/components/ui";

import { ROUTES } from "@/config/routes";

import styles from "./LoginPage.module.css";
import {
    useSearchParams
} from "next/navigation";

type LoginErrors = {
    email?: string;
    password?: string;
};

export default function LoginPage() {
    const searchParams = useSearchParams();

    const passwordChanged =
        searchParams.get("passwordChanged") === "true";
    const { login, status } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [showPassword, setShowPassword] =
        useState(false);

    const [pending, setPending] =
        useState(false);

    const [errors, setErrors] =
        useState<LoginErrors>({});

    const [serverError, setServerError] =
        useState("");

    const submitting = useRef(false);

    function validate(): boolean {
        const nextErrors: LoginErrors = {};

        if (!email.trim()) {
            nextErrors.email =
                "Email is required.";
        } else if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                email.trim()
            )
        ) {
            nextErrors.email =
                "Enter a valid email address.";
        }

        if (!password) {
            nextErrors.password =
                "Password is required.";
        }

        setErrors(nextErrors);

        return Object.keys(nextErrors).length === 0;
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (submitting.current) {
            return;
        }

        setServerError("");

        if (!validate()) {
            return;
        }

        submitting.current = true;
        setPending(true);

        try {
            await login({
                email: email.trim(),
                password
            });
        } catch (error) {
            if (!isRequestCancelled(error)) {
                setServerError(getErrorMessage(error));
            }
        } finally {
            submitting.current = false;
            setPending(false);
        }
    }

    const disabled =
        pending || status === "loading";

    return (
        <div className={styles.container}>
            <div className={styles.heading}>
                <h1>Welcome back</h1>

                <p>
                    Sign in to your FinMarket account.
                </p>
            </div>
            {passwordChanged && (
                <Alert variant="success">
                    Password changed successfully.
                    Sign in using your new password.
                </Alert>
            )}
            {serverError && (
                <Alert variant="error">
                    {serverError}
                </Alert>
            )}

            <form
                className={styles.form}
                onSubmit={handleSubmit}
                noValidate
            >
                <Input
                    id="email"
                    name="email"
                    label="Email address"
                    type="email"
                    autoComplete="username"
                    placeholder="you@example.com"
                    value={email}
                    disabled={disabled}
                    error={errors.email}
                    required
                    onChange={event => {
                        setEmail(event.target.value);

                        setErrors(previous => ({
                            ...previous,
                            email: undefined
                        }));

                        setServerError("");
                    }}
                />

                <div className={styles.passwordField}>
                    <Input
                        id="password"
                        name="password"
                        label="Password"
                        type={
                            showPassword
                                ? "text"
                                : "password"
                        }
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        disabled={disabled}
                        error={errors.password}
                        className={styles.passwordInput}
                        required
                        onChange={event => {
                            setPassword(event.target.value);

                            setErrors(previous => ({
                                ...previous,
                                password: undefined
                            }));

                            setServerError("");
                        }}
                    />

                    <button
                        type="button"
                        disabled={disabled}
                        className={styles.passwordToggle}
                        aria-label={
                            showPassword
                                ? "Hide password"
                                : "Show password"
                        }
                        aria-pressed={showPassword}
                        onClick={() => {
                            setShowPassword(
                                previous => !previous
                            );
                        }}
                    >
                        {showPassword
                            ? <EyeOff size={18} />
                            : <Eye size={18} />}
                    </button>
                </div>

                <Button
                    type="submit"
                    size="lg"
                    fullWidth
                    loading={disabled}
                    icon={<LogIn size={18} />}
                >
                    {disabled
                        ? "Signing in..."
                        : "Sign in"}
                </Button>
            </form>

            <div className={styles.footer}>
                <p>
                    Don&apos;t have an account?{" "}

                    <Link href={ROUTES.REGISTER}>
                        Create an account
                    </Link>
                </p>

                <p>
                    <Link href={ROUTES.HOME}>
                        Return to homepage
                    </Link>
                </p>
            </div>
        </div>
    );
}