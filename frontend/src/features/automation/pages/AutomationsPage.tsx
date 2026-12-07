"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import {
    Alert,
    Button,
    Card,
    DataTable,
    ErrorState,
    Input,
    PageHeader,
    Pagination,
    Select,
    type DataTableColumn
} from "@/components/ui";
import { useAuth } from "@/auth/AuthContext";
import { ROUTES, routePaths } from "@/config/routes";
import { ROLES } from "@/types/auth";

import { automationApi } from "../api/automationApi";
import { ACTIONS, TRIGGERS, humanize, toOptions, type AutomationRule } from "../api/automationTypes";
import { useApiData } from "../hooks/useApiData";
import { RuleStatusBadge } from "../components/StatusBadges";

import styles from "../components/automation.module.css";

type Filters = { trigger: string; action: string; enabled: string };

const NO_FILTERS: Filters = { trigger: "", action: "", enabled: "" };

export default function AutomationsPage() {
    const router = useRouter();
    const { hasRole } = useAuth();
    const isAdvisor = hasRole(ROLES.ADVISOR);
    const isAdmin = hasRole(ROLES.ADMIN);

    const [searchText, setSearchText] = useState("");
    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);

    // Search is sent to the API after a short pause in typing.
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearch(searchText.trim());
            setPage(1);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchText]);

    const query = {
        page,
        limit: pageSize,
        search: search || undefined,
        trigger: filters.trigger || undefined,
        action: filters.action || undefined,
        enabled: filters.enabled || undefined
    };

    const rules = useApiData(
        signal => automationApi.listRules(query, signal),
        JSON.stringify(query)
    );

    const setFilter = (key: keyof Filters, value: string) => {
        setFilters(previous => ({ ...previous, [key]: value }));
        setPage(1);
    };

    const reset = () => {
        setSearchText("");
        setSearch("");
        setFilters(NO_FILTERS);
        setPage(1);
    };

    const columns: DataTableColumn<AutomationRule>[] = [
        {
            key: "name",
            header: "Name",
            render: rule => (
                <div className={styles.cellStack}>
                    <Link href={routePaths.automationDetails(rule._id)}>{rule.name}</Link>
                    {rule.description && <span>{rule.description}</span>}
                </div>
            )
        },
        { key: "trigger", header: "Trigger", render: rule => humanize(rule.trigger) },
        { key: "action", header: "Action", render: rule => humanize(rule.action) },
        { key: "enabled", header: "Status", render: rule => <RuleStatusBadge enabled={rule.enabled} /> },
        {
            key: "campaign",
            header: "Campaign",
            render: rule => rule.campaignId
                ? <span className={styles.code}>{rule.campaignId}</span>
                : <span className={styles.muted}>None</span>
        },
        {
            key: "delay",
            header: "Delay",
            align: "right",
            render: rule => rule.delayMinutes === 0 ? "Immediate" : `${rule.delayMinutes} min`
        }
    ];

    return (
        <section className={styles.page}>
            <PageHeader
                title="Automations"
                description="Rules that react to lead, campaign and delivery events."
                actions={isAdvisor ? (
                    <Button
                        icon={<Plus size={18} aria-hidden="true" />}
                        onClick={() => router.push(ROUTES.AUTOMATIONS_CREATE)}
                    >
                        Create rule
                    </Button>
                ) : undefined}
            />

            {isAdmin && (
                <Alert variant="info" title="Read-only access">
                    {"Administrators can review automation data but can't create, change or simulate rules."}
                </Alert>
            )}

            <p className={styles.muted}>
                <Link href={ROUTES.AUTOMATION_EVENTS}>Activity events</Link>
                {" · "}
                <Link href={ROUTES.AUTOMATION_EXECUTIONS}>Executions</Link>
            </p>

            <Card padding="none">
                <div className={styles.filters}>
                    <div className={styles.search}>
                        <Input
                            label="Search"
                            type="search"
                            placeholder="Rule name"
                            value={searchText}
                            onChange={event => setSearchText(event.target.value)}
                        />
                    </div>
                    <div className={styles.filter}>
                        <Select
                            label="Trigger"
                            placeholder="All triggers"
                            options={toOptions(TRIGGERS)}
                            value={filters.trigger}
                            onChange={event => setFilter("trigger", event.target.value)}
                        />
                    </div>
                    <div className={styles.filter}>
                        <Select
                            label="Action"
                            placeholder="All actions"
                            options={toOptions(ACTIONS)}
                            value={filters.action}
                            onChange={event => setFilter("action", event.target.value)}
                        />
                    </div>
                    <div className={styles.filter}>
                        <Select
                            label="Status"
                            placeholder="All statuses"
                            options={[{ value: "true", label: "Enabled" }, { value: "false", label: "Disabled" }]}
                            value={filters.enabled}
                            onChange={event => setFilter("enabled", event.target.value)}
                        />
                    </div>
                    <Button variant="secondary" onClick={reset}>Reset</Button>
                </div>

                {rules.error ? (
                    <ErrorState message={rules.error} onRetry={rules.reload} />
                ) : (
                    <>
                        <DataTable
                            ariaLabel="Automation rules"
                            columns={columns}
                            data={rules.data ?? []}
                            getRowId={rule => rule._id}
                            loading={rules.loading}
                            emptyTitle={search || filters.trigger || filters.action || filters.enabled ? "No matching rules" : "No automation rules yet"}
                            emptyDescription={isAdvisor
                                ? "Create a rule to react to new leads, campaigns and deliveries."
                                : "Rules you can access will appear here."}
                            actions={rule => (
                                <>
                                    <Link href={routePaths.automationDetails(rule._id)}>View</Link>
                                    {isAdvisor && (
                                        <>
                                            {" · "}
                                            <Link href={routePaths.automationEdit(rule._id)}>Edit</Link>
                                        </>
                                    )}
                                </>
                            )}
                        />
                        <Pagination
                            page={page}
                            pageSize={pageSize}
                            total={rules.pagination?.total ?? 0}
                            onPageChange={setPage}
                            onPageSizeChange={size => {
                                setPageSize(size);
                                setPage(1);
                            }}
                            pageSizeOptions={[10, 20, 50, 100]}
                            disabled={rules.loading}
                        />
                    </>
                )}
            </Card>
        </section>
    );
}
