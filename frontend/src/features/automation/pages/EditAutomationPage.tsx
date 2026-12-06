"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Alert, ErrorState, LoadingState, PageHeader, useToast } from "@/components/ui";
import { useAuth } from "@/auth/AuthContext";
import { routePaths } from "@/config/routes";
import { ROLES } from "@/types/auth";

import { automationApi } from "../api/automationApi";
import type { AutomationRule, RuleInput } from "../api/automationTypes";
import { useApiData } from "../hooks/useApiData";
import RuleForm from "../components/RuleForm";

import styles from "../components/automation.module.css";

// Only fields that actually changed are sent, so the PATCH stays minimal.
export function changedFields(rule: AutomationRule, input: RuleInput): Partial<RuleInput> {
    const changes: Partial<RuleInput> = {};

    (Object.keys(input) as (keyof RuleInput)[]).forEach(key => {
        const before = key === "description" ? rule.description ?? "" : rule[key];

        if (JSON.stringify(before) !== JSON.stringify(input[key])) {
            (changes as Record<string, unknown>)[key] = input[key];
        }
    });

    return changes;
}

export default function EditAutomationPage({ id }: { id: string }) {
    const router = useRouter();
    const toast = useToast();
    const { hasRole } = useAuth();
    const rule = useApiData(signal => automationApi.getRule(id, signal), id);
    const detailsHref = routePaths.automationDetails(id);

    return (
        <section className={`${styles.page} ${styles.narrow}`}>
            <PageHeader
                title="Edit automation rule"
                description={rule.data?.name}
                backHref={detailsHref}
                backLabel="Back to rule"
            />

            {rule.loading && <LoadingState message="Loading rule" />}

            {rule.error && (
                <ErrorState
                    title={rule.status === 404 ? "Rule not found" : "The rule couldn't be loaded"}
                    message={rule.error}
                    onRetry={rule.status === 404 ? undefined : rule.reload}
                />
            )}

            {rule.data && !hasRole(ROLES.ADVISOR) && (
                <Alert variant="info" title="Only the owner can edit this rule">
                    {rule.data.allowSpecialistToggle && hasRole(ROLES.MARKETING_SPECIALIST)
                        ? "You can switch it on or off from the "
                        : "You can review it on the "}
                    <Link href={detailsHref}>rule details page</Link>.
                </Alert>
            )}

            {rule.data && hasRole(ROLES.ADVISOR) && (
                <RuleForm
                    initial={rule.data}
                    submitLabel="Save changes"
                    cancelHref={detailsHref}
                    onSubmit={async input => {
                        const changes = changedFields(rule.data as AutomationRule, input);

                        if (Object.keys(changes).length > 0) {
                            await automationApi.updateRule(id, changes);
                            toast.success("Rule updated");
                        } else {
                            toast.info("No changes to save");
                        }

                        router.push(detailsHref);
                    }}
                />
            )}
        </section>
    );
}
