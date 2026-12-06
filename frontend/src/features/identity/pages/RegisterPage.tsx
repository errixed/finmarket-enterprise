"use client";

import {
    useState,
    type FormEvent
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
    Alert,
    Button,
    Card,
    Input,
    Select,
    useToast
} from "@/components/ui";

import {
    ROLES,
    type RegistrationRole,
    type RegistrationCredentials
} from "@/types/auth";

import { ROUTES } from "@/config/routes";

import { identityApi } from "../api/identityApi";
import { useIdentityMutation } from "../hooks/useIdentityMutation";

import {
    validateName,
    validateEmail,
    validatePassword,
    validateConfirmation
} from "../utils/validation";

import AdvisorProfileFields, {
    EMPTY_PROFILE,
    toProfileInput
} from "../components/AdvisorProfileFields";

import styles from "./IdentityPages.module.css";

export default function RegisterPage() {
    const router = useRouter();
    const toast = useToast();
    const mutation = useIdentityMutation();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");

    const [role, setRole] =
        useState<RegistrationRole>(ROLES.ADVISOR);

    const [profile, setProfile] =
        useState(EMPTY_PROFILE);

    const [errors, setErrors] =
        useState<Record<string, string>>({});

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        mutation.clearError();

        const validation = {
            name: validateName(name),
            email: validateEmail(email),
            password: validatePassword(password),
            confirmation: validateConfirmation(
                password,
                confirmation
            )
        };

        setErrors(validation);

        if (Object.values(validation).some(Boolean)) {
            return;
        }

        const common = {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password
        };

        const input: RegistrationCredentials =
            role === ROLES.ADVISOR
                ? {
                    ...common,
                    role: ROLES.ADVISOR,
                    profile: toProfileInput(profile)
                }
                : {
                    ...common,
                    role: ROLES.MARKETING_SPECIALIST
                };

        await mutation.execute(async () => {
            await identityApi.register(input);

            setPassword("");
            setConfirmation("");

            toast.success(
                "Account created successfully. Please sign in."
            );

            router.replace(ROUTES.LOGIN);
        });
    }

    return (
        <div className={styles.authPage}>
            <div className={styles.heading}>
                <h1>Create an account</h1>

                <p>
                    Join FinMarket as a Financial Advisor
                    or Marketing Specialist.
                </p>
            </div>

            {mutation.error && (
                <Alert variant="error">
                    {mutation.error}
                </Alert>
            )}

            <form
                className={styles.form}
                onSubmit={handleSubmit}
                noValidate
            >
                <Input
                    label="Full name"
                    value={name}
                    required
                    maxLength={100}
                    autoComplete="name"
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
                    autoComplete="email"
                    error={errors.email}
                    disabled={mutation.pending}
                    onChange={event =>
                        setEmail(event.target.value)
                    }
                />

                <Select
                    label="Account type"
                    value={role}
                    required
                    disabled={mutation.pending}
                    options={[
                        {
                            value: ROLES.ADVISOR,
                            label: "Financial Advisor"
                        },
                        {
                            value: ROLES.MARKETING_SPECIALIST,
                            label: "Marketing Specialist"
                        }
                    ]}
                    onChange={event => {
                        const value = event.target.value;

                        if (
                            value === ROLES.ADVISOR ||
                            value === ROLES.MARKETING_SPECIALIST
                        ) {
                            setRole(value);
                        }
                    }}
                />

                <Input
                    label="Password"
                    type="password"
                    value={password}
                    required
                    autoComplete="new-password"
                    hint="At least 8 characters."
                    error={errors.password}
                    disabled={mutation.pending}
                    onChange={event =>
                        setPassword(event.target.value)
                    }
                />

                <Input
                    label="Confirm password"
                    type="password"
                    value={confirmation}
                    required
                    autoComplete="new-password"
                    error={errors.confirmation}
                    disabled={mutation.pending}
                    onChange={event =>
                        setConfirmation(event.target.value)
                    }
                />

                {role === ROLES.ADVISOR && (
                    <Card
                        title="Advisor profile"
                        description="You can update your profile later."
                    >
                        <AdvisorProfileFields
                            value={profile}
                            onChange={setProfile}
                            disabled={mutation.pending}
                        />
                    </Card>
                )}

                <Button
                    type="submit"
                    fullWidth
                    size="lg"
                    loading={mutation.pending}
                >
                    Create account
                </Button>
            </form>

            <p className={styles.footer}>
                Already have an account?{" "}
                <Link href={ROUTES.LOGIN}>
                    Sign in
                </Link>
            </p>
        </div>
    );
}