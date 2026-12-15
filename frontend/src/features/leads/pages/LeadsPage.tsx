"use client";
import { useCallback, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, DataTable, Input, PageHeader, Pagination, Select, StatusBadge, type DataTableColumn } from "@/components/ui";
import { Plus, Columns3 } from "lucide-react";
import { displayDate, leadApi, sources, statuses, statusLabel, type Lead, type LeadFilters } from "../api/leadApi";
import LeadAccess from "../components/LeadAccess";
import { LeadResource } from "../components/LeadResource";
import { useLeadResource } from "../hooks/useLeadResource";
import styles from "../components/Leads.module.css";

const initial = {search: "", interest: "", status: "", source: "", marketingConsent: "", archived: false};
const all = {value: "", label: "All"};
const options = (values: readonly string[]) => [all, ...values.map(value => ({value, label: statusLabel(value)}))];
const columns: DataTableColumn<Lead>[] = [
    {key: "name", header: "Name", render: row => <Link className={styles.link} href={`/leads/${row._id}`}>{row.name}</Link>},
    {key: "email", header: "Email", render: row => row.email},
    {key: "phone", header: "Phone", render: row => row.phone || "—"},
    {key: "interest", header: "Interest", render: row => row.interest},
    {key: "source", header: "Source", render: row => <span className={styles.noWrap}>{statusLabel(row.source)}</span>},
    {key: "status", header: "Status", render: row => <StatusBadge status={row.archivedAt ? "ARCHIVED" : row.status} />},
    {key: "consent", header: "Consent", render: row => <StatusBadge status={row.marketingConsent ? "CONSENTED" : row.unsubscribedAt ? "UNSUBSCRIBED" : "NOT_GRANTED"} label={row.marketingConsent ? "Granted" : row.unsubscribedAt ? "Withdrawn" : "Not granted"} />},
    {key: "updated", header: "Last updated", render: row => displayDate(row.updatedAt)}
];

function Directory() {
    const router = useRouter();
    const [draft, setDraft] = useState(initial);
    const [filters, setFilters] = useState(initial);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(20);
    const load = useCallback((signal: AbortSignal) => {
        const query: LeadFilters = {search: filters.search || undefined, interest: filters.interest || undefined,
            status: filters.status || undefined, source: filters.source || undefined,
            marketingConsent: filters.marketingConsent || undefined, archived: filters.archived, page, limit};
        return leadApi.list(query, signal);
    }, [filters, page, limit]);
    const state = useLeadResource(load);
    const change = (event: FormEvent<HTMLFormElement>) => {event.preventDefault(); setFilters({...draft}); setPage(1);};

    return <div className={styles.stack}>
        <PageHeader title="Lead directory" description="Manage prospective clients, consent and lifecycle." actions={<div className={styles.actions}>
            <Button variant="secondary" icon={<Columns3 size={16}/>} onClick={() => router.push("/leads?view=pipeline")}>Pipeline</Button>
            <Button icon={<Plus size={16}/>} onClick={() => router.push("/leads/create")}>Add lead</Button>
        </div>}/>
        <Card>
            <form className={styles.filters} onSubmit={change}>
                <Input label="Search" placeholder="Name or email" value={draft.search} onChange={e => setDraft({...draft, search:e.target.value})}/>
                <Input label="Interest" value={draft.interest} onChange={e => setDraft({...draft, interest:e.target.value})}/>
                <Select label="Status" options={options(statuses)} value={draft.status} onChange={e => setDraft({...draft,status:e.target.value})}/>
                <Select label="Source" options={options(sources)} value={draft.source} onChange={e => setDraft({...draft,source:e.target.value})}/>
                <Select label="Consent" options={[all,{value:"true",label:"Granted"},{value:"false",label:"Not granted"}]} value={draft.marketingConsent} onChange={e => setDraft({...draft,marketingConsent:e.target.value})}/>
                <Select label="Records" options={[{value:"false",label:"Active"},{value:"true",label:"Archived"}]} value={String(draft.archived)} onChange={e => setDraft({...draft,archived:e.target.value === "true"})}/>
                <div className={styles.actions}><Button variant="secondary" onClick={() => {setDraft(initial);setFilters(initial);setPage(1);}}>Reset</Button><Button type="submit">Search</Button></div>
            </form>
        </Card>
        <Card padding="none">
            <LeadResource state={state}>{data => <>
                <DataTable columns={columns} data={data.records} getRowId={row=>row._id} ariaLabel="Lead directory" emptyTitle="No matching leads" emptyDescription="Change the filters or create a new lead." actions={row=><div className={styles.actions}>
                    <Button size="sm" variant="secondary" onClick={()=>router.push(`/leads/${row._id}`)}>View</Button>
                    {!row.archivedAt && <Button size="sm" variant="ghost" onClick={()=>router.push(`/leads/${row._id}/edit`)}>Edit</Button>}
                </div>}/>
                <div className={styles.tableFooter}><Pagination page={page} pageSize={limit} total={data.pagination.total} onPageChange={setPage} onPageSizeChange={size=>{setLimit(size);setPage(1);}}/></div>
            </>}</LeadResource>
        </Card>
    </div>;
}
export default function LeadsPage() {return <LeadAccess><Directory/></LeadAccess>;}
