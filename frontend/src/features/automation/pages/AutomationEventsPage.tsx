"use client";

import { useState } from "react";

import {
    Button,
    Card,
    DataTable,
    ErrorState,
    Input,
    Modal,
    PageHeader,
    Pagination,
    Select,
    type DataTableColumn
} from "@/components/ui";
import { useAuth } from "@/auth/AuthContext";
import { ROUTES } from "@/config/routes";
import { ROLES } from "@/types/auth";

import { automationApi } from "../api/automationApi";
import {
    ENTITY_TYPES,
    EVENT_TYPES,
    PROCESSING_STATUSES,
    humanize,
    toOptions,
    type ActivityEvent
} from "../api/automationTypes";
import { useApiData } from "../hooks/useApiData";
import { ProcessingStatusBadge, SourceBadge, formatDateTime } from "../components/StatusBadges";
import EventSimulator from "../components/EventSimulator";

import styles from "../components/automation.module.css";

type Filters = {
    eventType: string;
    entityType: string;
    source: string;
    processingStatus: string;
    from: string;
    to: string;
};

const NO_FILTERS: Filters = { eventType: "", entityType: "", source: "", processingStatus: "", from: "", to: "" };

// <input type="date"> gives YYYY-MM-DD; "to" covers the whole selected day.
const toIso = (date: string, endOfDay = false) =>
    date ? new Date(`${date}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}`).toISOString() : undefined;

export default function AutomationEventsPage() {
    const { hasRole } = useAuth();
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [selected, setSelected] = useState<ActivityEvent | null>(null);

    const query = {
        page,
        limit: pageSize,
        eventType: filters.eventType || undefined,
        entityType: filters.entityType || undefined,
        source: filters.source || undefined,
        processingStatus: filters.processingStatus || undefined,
        from: toIso(filters.from),
        to: toIso(filters.to, true)
    };

    const events = useApiData(signal => automationApi.listEvents(query, signal), JSON.stringify(query));

    const setFilter = (key: keyof Filters, value: string) => {
        setFilters(previous => ({ ...previous, [key]: value }));
        setPage(1);
    };

    const columns: DataTableColumn<ActivityEvent>[] = [
        {
            key: "eventType",
            header: "Event",
            render: event => (
                <div className={styles.cellStack}>
                    {humanize(event.eventType)}
                    <span className={styles.code}>{event.eventId}</span>
                </div>
            )
        },
        {
            key: "entity",
            header: "Record",
            render: event => (
                <div className={styles.cellStack}>
                    {humanize(event.entityType)}
                    <span className={styles.code}>{event.entityId}</span>
                </div>
            )
        },
        { key: "source", header: "Source", render: event => <SourceBadge simulated={event.source === "SIMULATION"} /> },
        { key: "status", header: "Processing", render: event => <ProcessingStatusBadge status={event.processingStatus} /> },
        { key: "matched", header: "Rules matched", align: "right", render: event => event.matchedRuleCount ?? 0 },
        { key: "occurredAt", header: "Occurred", render: event => formatDateTime(event.occurredAt) }
    ];

    return (
        <section className={styles.page}>
            <PageHeader
                title="Activity events"
                description="Lead, campaign and delivery events received by automation."
                backHref={ROUTES.AUTOMATIONS}
                backLabel="Back to automations"
            />

            {hasRole(ROLES.ADVISOR) && <EventSimulator onSimulated={events.reload} />}

            <Card padding="none">
                <div className={styles.filters}>
                    <div className={styles.filter}>
                        <Select
                            label="Event type"
                            placeholder="All events"
                            options={toOptions(EVENT_TYPES)}
                            value={filters.eventType}
                            onChange={event => setFilter("eventType", event.target.value)}
                        />
                    </div>
                    <div className={styles.filter}>
                        <Select
                            label="Record type"
                            placeholder="All records"
                            options={toOptions(ENTITY_TYPES)}
                            value={filters.entityType}
                            onChange={event => setFilter("entityType", event.target.value)}
                        />
                    </div>
                    <div className={styles.filter}>
                        <Select
                            label="Source"
                            placeholder="All sources"
                            options={[{ value: "INTERNAL", label: "Real event" }, { value: "SIMULATION", label: "Simulated" }]}
                            value={filters.source}
                            onChange={event => setFilter("source", event.target.value)}
                        />
                    </div>
                    <div className={styles.filter}>
                        <Select
                            label="Processing"
                            placeholder="All statuses"
                            options={toOptions(PROCESSING_STATUSES)}
                            value={filters.processingStatus}
                            onChange={event => setFilter("processingStatus", event.target.value)}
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

                {events.error ? (
                    <ErrorState message={events.error} onRetry={events.reload} />
                ) : (
                    <>
                        <DataTable
                            ariaLabel="Activity events"
                            columns={columns}
                            data={events.data ?? []}
                            getRowId={event => event._id}
                            loading={events.loading}
                            emptyTitle="No events found"
                            emptyDescription="Events appear when leads, campaigns or deliveries change."
                            actions={event => (
                                <Button variant="ghost" size="sm" onClick={() => setSelected(event)}>Details</Button>
                            )}
                        />
                        <Pagination
                            page={page}
                            pageSize={pageSize}
                            total={events.pagination?.total ?? 0}
                            onPageChange={setPage}
                            onPageSizeChange={size => { setPageSize(size); setPage(1); }}
                            pageSizeOptions={[10, 20, 50, 100]}
                            disabled={events.loading}
                        />
                    </>
                )}
            </Card>

            <Modal
                open={selected !== null}
                title={selected ? humanize(selected.eventType) : "Event"}
                onClose={() => setSelected(null)}
            >
                {selected && (
                    <dl className={styles.details}>
                        <div><dt>Event id</dt><dd className={styles.code}>{selected.eventId}</dd></div>
                        <div><dt>Record</dt><dd>{humanize(selected.entityType)} <span className={styles.code}>{selected.entityId}</span></dd></div>
                        <div><dt>Source</dt><dd><SourceBadge simulated={selected.source === "SIMULATION"} /></dd></div>
                        <div><dt>Processing</dt><dd><ProcessingStatusBadge status={selected.processingStatus} /></dd></div>
                        <div><dt>Rules matched</dt><dd>{selected.matchedRuleCount ?? 0}</dd></div>
                        <div><dt>Occurred</dt><dd>{formatDateTime(selected.occurredAt)}</dd></div>
                        {selected.campaignId && <div><dt>Campaign</dt><dd className={styles.code}>{selected.campaignId}</dd></div>}
                        {selected.processingError && <div><dt>Error</dt><dd>{selected.processingError}</dd></div>}
                        <div>
                            <dt>Metadata</dt>
                            <dd className={styles.code}>
                                {Object.keys(selected.metadata ?? {}).length
                                    ? JSON.stringify(selected.metadata, null, 2)
                                    : "None"}
                            </dd>
                        </div>
                    </dl>
                )}
            </Modal>
        </section>
    );
}
