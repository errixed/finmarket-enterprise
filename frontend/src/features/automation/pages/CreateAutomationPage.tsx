"use client";

import { useRouter } from "next/navigation";

import { PageHeader, useToast } from "@/components/ui";
import { ROUTES, routePaths } from "@/config/routes";

import { automationApi } from "../api/automationApi";
import RuleForm from "../components/RuleForm";

import styles from "../components/automation.module.css";

export default function CreateAutomationPage() {
    const router = useRouter();
    const toast = useToast();

    return (
        <section className={`${styles.page} ${styles.narrow}`}>
            <PageHeader
                title="Create automation rule"
                description="Rules are created switched off unless you enable them."
                backHref={ROUTES.AUTOMATIONS}
                backLabel="Back to automations"
            />

            <RuleForm
                submitLabel="Create rule"
                cancelHref={ROUTES.AUTOMATIONS}
                onSubmit={async input => {
                    const response = await automationApi.createRule(input);

                    toast.success("Rule created");
                    router.push(routePaths.automationDetails(response.data._id));
                }}
            />
        </section>
    );
}
