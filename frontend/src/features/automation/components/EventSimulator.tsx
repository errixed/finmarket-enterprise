"use client";

import { useState, type FormEvent } from "react";

import { Alert, Button, Card, Input, Select, useToast } from "@/components/ui";
import ApiError from "@/api/ApiError";
import { getErrorMessage } from "@/api/errorUtils";

import { automationApi } from "../api/automationApi";
import { TRIGGERS, humanize, type SimulationResult, type Trigger } from "../api/automationTypes";
import { ExecutionStatusBadge, formatDateTime } from "./StatusBadges";

import styles from "./automation.module.css";

const ENTITY_FOR_TRIGGER = (trigger: Trigger) =>
    trigger.startsWith("CAMPAIGN") ? "CAMPAIGN" : trigger.startsWith("DELIVERY") ? "DELIVERY_JOB" : "LEAD";

// Advisor-only development tool. The backend records simulated executions
// only; it never calls Delivery and is disabled in production by default.
export default function EventSimulator({ onSimulated }: { onSimulated: () => void }) {
    const toast = useToast();
    const [trigger, setTrigger] = useState<Trigger>("LEAD_CREATED");
    const [entityId, setEntityId] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);
    const [result, setResult] = useState<SimulationResult | null>(null);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (pending) return;

        const id = entityId.trim();

        if (id && !/^[a-f0-9]{24}$/i.test(id)) {
            setError("Enter a valid record id, or leave it blank to use the sample lead.");
            return;
        }

        if (!id && ENTITY_FOR_TRIGGER(trigger) !== "LEAD") {
            setError("Campaign and delivery events need the id of one of your records.");
            return;
        }

        setPending(true);
        setError(null);

        try {
            const response = await automationApi.simulateEvent({
                eventType: trigger,
                ...(id ? { entityType: ENTITY_FOR_TRIGGER(trigger), entityId: id } : {})
            });

            setResult(response.data);
            toast.success(`Simulated event matched ${response.data.simulatedActions.length} rule(s).`);
            onSimulated();
        } catch (caught) {
            setError(
                caught instanceof ApiError && caught.code === "SIMULATION_DISABLED"
                    ? "Event simulation is turned off in this environment."
                    : getErrorMessage(caught)
            );
        } finally {
            setPending(false);
        }
    }

    return (
        <Card
            title="Event simulator"
            description="Development only. Simulated events create simulated executions and never send anything."
        >
            <form className={styles.form} onSubmit={handleSubmit} noValidate>
                <Alert variant="warning" title="Simulated">
                    Results are labelled as simulated and are counted apart from real executions.
                </Alert>

                {error && <Alert variant="error">{error}</Alert>}

                <div className={styles.row}>
                    <Select
                        label="Event type"
                        options={TRIGGERS.map(value => ({ value, label: humanize(value) }))}
                        value={trigger}
                        onChange={event => setTrigger(event.target.value as Trigger)}
                    />
                    <Input
                        label="Record id"
                        value={entityId}
                        hint="Optional for lead events: blank uses the sample lead."
                        onChange={event => setEntityId(event.target.value)}
                    />
                </div>

                <div className={styles.actions}>
                    <Button type="submit" loading={pending}>Simulate event</Button>
                </div>
            </form>

            {result && (
                <div className={styles.fields} aria-live="polite">
                    <p className={styles.muted}>
                        Event <span className={styles.code}>{result.event.eventId}</span> matched{" "}
                        {result.simulatedActions.length} rule(s).
                    </p>
                    {result.simulatedActions.length > 0 && (
                        <ul className={styles.list}>
                            {result.simulatedActions.map(action => (
                                <li key={action.ruleId}>
                                    <strong>{action.ruleName ?? "Rule"}</strong>: {humanize(action.action)},{" "}
                                    {formatDateTime(action.scheduledFor)} <ExecutionStatusBadge status={action.status} />
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </Card>
    );
}
