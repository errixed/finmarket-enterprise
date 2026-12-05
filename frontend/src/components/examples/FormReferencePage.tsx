"use client";

import {
    useState,
    type FormEvent
} from "react";

import Link from "next/link";

import {
    PageHeader,
    Card,
    Input,
    Select,
    Textarea,
    Button,
    Alert
} from "@/components/ui";

import styles from "./FormReferencePage.module.css";

type FormValues = {
    name: string;
    email: string;
    status: string;
    description: string;
};

type FormErrors = Partial<
    Record<keyof FormValues, string>
>;

export default function FormReferencePage({
    mode
}: {
    mode: "create" | "edit";
}) {
    const [values, setValues] =
        useState<FormValues>({
            name: mode === "edit"
                ? "Reference Record"
                : "",
            email: mode === "edit"
                ? "reference@example.com"
                : "",
            status: "ACTIVE",
            description: mode === "edit"
                ? "Synthetic demonstration record."
                : ""
        });

    const [errors, setErrors] =
        useState<FormErrors>({});

    const [saved, setSaved] =
        useState(false);

    function updateField(
        field: keyof FormValues,
        value: string
    ) {
        setValues(previous => ({
            ...previous,
            [field]: value
        }));

        setErrors(previous => ({
            ...previous,
            [field]: undefined
        }));

        setSaved(false);
    }

    function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        const nextErrors: FormErrors = {};

        if (!values.name.trim()) {
            nextErrors.name = "Name is required.";
        }

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                values.email.trim()
            )
        ) {
            nextErrors.email =
                "Enter a valid email address.";
        }

        if (!values.description.trim()) {
            nextErrors.description =
                "Description is required.";
        }

        setErrors(nextErrors);

        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        setSaved(true);
    }

    return (
        <section className={styles.page}>
            <PageHeader
                title={
                    mode === "create"
                        ? "Create Record"
                        : "Edit Record"
                }
                description="Standalone shared form reference."
                backHref="/dev-ui"
            />

            <Alert variant="info">
                This form uses synthetic data and does not
                write to MongoDB.
            </Alert>

            {saved && (
                <Alert variant="success">
                    Validation succeeded. No database
                    changes were made.
                </Alert>
            )}

            <form
                className={styles.form}
                onSubmit={handleSubmit}
                noValidate
            >
                <Card
                    title="General information"
                    description="Enter the required record information."
                >
                    <div className={styles.fields}>
                        <Input
                            label="Name"
                            value={values.name}
                            required
                            error={errors.name}
                            onChange={event => {
                                updateField(
                                    "name",
                                    event.target.value
                                );
                            }}
                        />

                        <Input
                            label="Email"
                            type="email"
                            value={values.email}
                            required
                            error={errors.email}
                            onChange={event => {
                                updateField(
                                    "email",
                                    event.target.value
                                );
                            }}
                        />

                        <Select
                            label="Status"
                            value={values.status}
                            options={[
                                {
                                    value: "ACTIVE",
                                    label: "Active"
                                },
                                {
                                    value: "INACTIVE",
                                    label: "Inactive"
                                }
                            ]}
                            required
                            onChange={event => {
                                updateField(
                                    "status",
                                    event.target.value
                                );
                            }}
                        />
                    </div>
                </Card>

                <Card title="Additional information">
                    <Textarea
                        label="Description"
                        value={values.description}
                        required
                        error={errors.description}
                        onChange={event => {
                            updateField(
                                "description",
                                event.target.value
                            );
                        }}
                    />
                </Card>

                <div className={styles.actions}>
                    <Link href="/dev-ui">
                        Cancel
                    </Link>

                    <Button type="submit">
                        Save record
                    </Button>
                </div>
            </form>
        </section>
    );
}