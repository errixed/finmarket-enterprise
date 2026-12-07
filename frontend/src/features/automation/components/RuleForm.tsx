"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";

import { Alert, Button, Card, Input, Select, Textarea } from "@/components/ui";
import { apiClient } from "@/api/apiClient";
import ApiError from "@/api/ApiError";
import { getErrorMessage } from "@/api/errorUtils";

import {
    ACTIONS,
    DELAY_MINUTES_MAX,
    TRIGGERS,
    humanize,
    isActionAllowed,
    isEmailAction,
    type Action,
    type AutomationRule,
    type RuleInput,
    type Trigger
} from "../api/automationTypes";

import styles from "./automation.module.css";

type FieldErrors = Partial<Record<keyof RuleInput | "subject" | "body" | "form", string>>;

export type RuleFormProps = {
    initial?: AutomationRule;
    submitLabel: string;
    cancelHref: string;
    onSubmit: (input: RuleInput) => Promise<void>;
};

const EMPTY: RuleInput = {
    name: "",
    description: "",
    trigger: "LEAD_CREATED",
    action: "CREATE_NOTIFICATION",
    campaignId: null,
    delayMinutes: 0,
    enabled: false,
    actionConfig: { subject: "", body: "" },
    allowSpecialistToggle: false
};

type CampaignOption = { _id?: string; id?: string; name?: string; title?: string };

// Campaigns are read from M3's endpoint for the picker only. If it is not
// available, the field falls back to entering the campaign id.
function useCampaignOptions() {
    const [options, setOptions] = useState<{ value: string; label: string }[] | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        apiClient.get<unknown>("/campaigns", { signal: controller.signal })
            .then(response => {
                const list = Array.isArray(response.data)
                    ? response.data as CampaignOption[]
                    : [];

                setOptions(list
                    .map(item => ({
                        value: String(item._id ?? item.id ?? ""),
                        label: String(item.name ?? item.title ?? item._id ?? item.id ?? "")
                    }))
                    .filter(item => /^[a-f0-9]{24}$/i.test(item.value)));
            })
            .catch(() => setOptions(null));

        return () => controller.abort();
    }, []);

    return options;
}

// The backend joins validation problems into one message, each sentence
// starting with the field name. Map them back to the fields.
const FIELD_PREFIXES: [string, keyof FieldErrors][] = [
    ["actionConfig.subject", "subject"],
    ["actionConfig.body", "body"],
    ["actionConfig", "subject"],
    ["allowSpecialistToggle", "allowSpecialistToggle"],
    ["delayMinutes", "delayMinutes"],
    ["description", "description"],
    ["campaignId", "campaignId"],
    ["trigger", "trigger"],
    ["action", "action"],
    ["enabled", "enabled"],
    ["name", "name"]
];

export function mapValidationErrors(message: string): FieldErrors {
    const errors: FieldErrors = {};
    const unmatched: string[] = [];

    for (const sentence of message.split(/(?<=\.)\s+/).filter(Boolean)) {
        const match = FIELD_PREFIXES.find(([prefix]) => sentence.startsWith(prefix));

        if (match && !errors[match[1]]) errors[match[1]] = sentence;
        else unmatched.push(sentence);
    }

    if (unmatched.length) errors.form = unmatched.join(" ");

    return errors;
}

export function validateRule(input: RuleInput): FieldErrors {
    const errors: FieldErrors = {};

    const name = input.name.trim();

    if (!name) errors.name = "Enter a rule name.";
    else if (name.length < 3 || name.length > 150) errors.name = "Use 3 to 150 characters.";

    if (!isActionAllowed(input.trigger, input.action)) {
        errors.action = "Campaign and delivery triggers can only create a notification.";
    }

    if (!Number.isInteger(input.delayMinutes) || input.delayMinutes < 0 || input.delayMinutes > DELAY_MINUTES_MAX) {
        errors.delayMinutes = `Enter whole minutes from 0 to ${DELAY_MINUTES_MAX}.`;
    }

    if (isEmailAction(input.action) && input.enabled && !input.campaignId) {
        errors.campaignId = "An enabled email rule must name a campaign.";
    }

    if (input.campaignId && !/^[a-f0-9]{24}$/i.test(input.campaignId)) {
        errors.campaignId = "Enter a valid campaign id.";
    }

    return errors;
}

export default function RuleForm({ initial, submitLabel, cancelHref, onSubmit }: RuleFormProps) {
    const [values, setValues] = useState<RuleInput>(() =>
        initial
            ? {
                name: initial.name,
                description: initial.description ?? "",
                trigger: initial.trigger,
                action: initial.action,
                campaignId: initial.campaignId,
                delayMinutes: initial.delayMinutes,
                enabled: initial.enabled,
                actionConfig: {
                    subject: initial.actionConfig?.subject ?? "",
                    body: initial.actionConfig?.body ?? ""
                },
                allowSpecialistToggle: initial.allowSpecialistToggle
            }
            : EMPTY
    );
    const [errors, setErrors] = useState<FieldErrors>({});
    const [submitting, setSubmitting] = useState(false);
    const campaigns = useCampaignOptions();

    const actionOptions = useMemo(
        () => ACTIONS.map(action => ({
            value: action,
            label: humanize(action),
            disabled: !isActionAllowed(values.trigger, action)
        })),
        [values.trigger]
    );

    const set = <K extends keyof RuleInput>(key: K, value: RuleInput[K]) => {
        setValues(previous => ({ ...previous, [key]: value }));
        setErrors(previous => ({ ...previous, [key]: undefined, form: undefined }));
    };

    const changeTrigger = (trigger: Trigger) => {
        setValues(previous => ({
            ...previous,
            trigger,
            // An incompatible action is reset instead of being sent and rejected.
            action: isActionAllowed(trigger, previous.action) ? previous.action : "CREATE_NOTIFICATION"
        }));
        setErrors({});
    };

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (submitting) return;

        const clientErrors = validateRule(values);

        if (Object.keys(clientErrors).length) {
            setErrors(clientErrors);
            return;
        }

        setSubmitting(true);
        setErrors({});

        try {
            await onSubmit({
                ...values,
                name: values.name.trim(),
                description: values.description.trim()
            });
        } catch (error) {
            setErrors(
                error instanceof ApiError && error.status === 400
                    ? mapValidationErrors(error.message)
                    : { form: getErrorMessage(error) }
            );
            setSubmitting(false);
        }
    }

    const email = isEmailAction(values.action);

    return (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {errors.form && <Alert variant="error" title="The rule wasn't saved">{errors.form}</Alert>}

            <Card title="Rule" description="Name the rule and choose when it runs.">
                <div className={styles.fields}>
                    <Input
                        label="Name"
                        required
                        maxLength={150}
                        value={values.name}
                        error={errors.name}
                        onChange={event => set("name", event.target.value)}
                    />
                    <Textarea
                        label="Description"
                        rows={3}
                        maxLength={1000}
                        value={values.description}
                        error={errors.description}
                        onChange={event => set("description", event.target.value)}
                    />
                    <div className={styles.row}>
                        <Select
                            label="Trigger"
                            required
                            options={TRIGGERS.map(trigger => ({ value: trigger, label: humanize(trigger) }))}
                            value={values.trigger}
                            error={errors.trigger}
                            onChange={event => changeTrigger(event.target.value as Trigger)}
                        />
                        <Select
                            label="Action"
                            required
                            options={actionOptions}
                            value={values.action}
                            error={errors.action}
                            hint={values.trigger.startsWith("LEAD") || values.trigger === "CONSULTATION_REQUESTED"
                                ? undefined
                                : "Campaign and delivery triggers can only create a notification."}
                            onChange={event => set("action", event.target.value as Action)}
                        />
                    </div>
                </div>
            </Card>

            <Card title="Schedule and campaign">
                <div className={styles.fields}>
                    <div className={styles.row}>
                        <Input
                            label="Delay (minutes)"
                            type="number"
                            min={0}
                            max={DELAY_MINUTES_MAX}
                            step={1}
                            value={String(values.delayMinutes)}
                            error={errors.delayMinutes}
                            hint="0 runs right away. Up to 30 days."
                            onChange={event => set("delayMinutes", event.target.value === "" ? 0 : Number(event.target.value))}
                        />
                        {campaigns && campaigns.length > 0 ? (
                            <Select
                                label="Campaign"
                                placeholder="No campaign"
                                options={campaigns}
                                value={values.campaignId ?? ""}
                                error={errors.campaignId}
                                hint={email ? "Required before an email rule can be enabled." : undefined}
                                onChange={event => set("campaignId", event.target.value || null)}
                            />
                        ) : (
                            <Input
                                label="Campaign id"
                                value={values.campaignId ?? ""}
                                error={errors.campaignId}
                                hint={email ? "Required before an email rule can be enabled." : "Optional."}
                                onChange={event => set("campaignId", event.target.value.trim() || null)}
                            />
                        )}
                    </div>
                    <label className={styles.checkbox}>
                        <input
                            type="checkbox"
                            checked={values.enabled}
                            onChange={event => set("enabled", event.target.checked)}
                        />
                        Enabled
                    </label>
                    <label className={styles.checkbox}>
                        <input
                            type="checkbox"
                            checked={values.allowSpecialistToggle}
                            onChange={event => set("allowSpecialistToggle", event.target.checked)}
                        />
                        Let assigned specialists switch this rule on or off
                    </label>
                </div>
            </Card>

            {email && (
                <Card title="Email content" description="Leave blank to use the default message.">
                    <div className={styles.fields}>
                        <Input
                            label="Subject"
                            maxLength={200}
                            value={values.actionConfig.subject}
                            error={errors.subject}
                            onChange={event => set("actionConfig", { ...values.actionConfig, subject: event.target.value })}
                        />
                        <Textarea
                            label="Body"
                            rows={5}
                            maxLength={10000}
                            value={values.actionConfig.body}
                            error={errors.body}
                            onChange={event => set("actionConfig", { ...values.actionConfig, body: event.target.value })}
                        />
                    </div>
                </Card>
            )}

            <div className={styles.actions}>
                <Link href={cancelHref}>Cancel</Link>
                <Button type="submit" loading={submitting}>{submitLabel}</Button>
            </div>
        </form>
    );
}
