"use client";

import { useState } from "react";

import { Button, Card, ErrorState, Input, PageHeader, Pagination, Select } from "@/components/ui";
import { ROUTES } from "@/config/routes";

import { automationApi } from "../api/automationApi";
import {
    ACTIONS,
    EXECUTION_STATUSES,
    EXECUTION_STATUS_LABEL,
    toOptions,
    type ExecutionStatus
} from "../api/automationTypes";
import { useApiData } from "../hooks/useApiData";
import ExecutionsTable from "../components/ExecutionsTable";

import styles from "../components/automation.module.css";

type Filters = { status: string; action: string; simulated: string; from: string; to: string };

const NO_FILTERS: Filters = { status: "", action: "", simulated: "", from: "", to: "" };

const toIso = (date: string, endOfDay = false) =>
    date ? new Date(`${date}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}`).toISOString() : undefined;

export default function AutomationExecutionsPage() {
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);

    const query = {
        page,
        limit: pageSize,
        status: filters.status || undefined,
        action: filters.action || undefined,
        simulated: filters.simulated || undefined,
        from: toIso(filters.from),
        to: toIso(filters.to, true)
    };

    const executions = useApiData(signal => automationApi.listExecutions(query, signal), JSON.stringify(query));

    const setFilter = (key: keyof Filters, value: string) => {
        setFilters(previous => ({ ...previous, [key]: value }));
        setPage(1);
    };

    return (
        <section className={styles.page}>
            <PageHeader
                title="Automation executions"
                description="Each row is one rule reacting to one event. Simulated and uncertain results are labelled."
                backHref={ROUTES.AUTOMATIONS}
                backLabel="Back to automations"
            />

            <Card padding="none">
                <div className={styles.filters}>
                    <div className={styles.filter}>
                        <Select
                            label="Status"
                            placeholder="All statuses"
                            options={EXECUTION_STATUSES.map(value => ({
                                value,
                                label: EXECUTION_STATUS_LABEL[value as ExecutionStatus]
                            }))}
                            value={filters.status}
                            onChange={event => setFilter("status", event.target.value)}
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
                            label="Source"
                            placeholder="Real and simulated"
                            options={[{ value: "false", label: "Real only" }, { value: "true", label: "Simulated only" }]}
                            value={filters.simulated}
                            onChange={event => setFilter("simulated", event.target.value)}
                        />
                    </div>
                    <div className={styles.filter}>
                        <Input label="From" type="date" value={filters.from} onChange={event => setFilter("from", event.target.value)} />
                    </div>
                    <div className={styles.filter}>
                        <Input label="To" type="date" value={filters.to} onChange={event => setFilter("to", event.target.value)} />
                    </div>
                    <Button variant="secondary" onClick={() => { setFilters(NO_FILTERS); setPage(1); }}>Reset</Button>
                </div>

                {executions.error ? (
                    <ErrorState message={executions.error} onRetry={executions.reload} />
                ) : (
                    <>
                        <ExecutionsTable executions={executions.data ?? []} loading={executions.loading} />
                        <Pagination
                            page={page}
                            pageSize={pageSize}
                            total={executions.pagination?.total ?? 0}
                            onPageChange={setPage}
                            onPageSizeChange={size => { setPageSize(size); setPage(1); }}
                            pageSizeOptions={[10, 20, 50, 100]}
                            disabled={executions.loading}
                        />
                    </>
                )}
            </Card>
        </section>
    );
}
