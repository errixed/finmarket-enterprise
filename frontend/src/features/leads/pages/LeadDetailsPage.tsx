"use client";
import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, PageHeader, StatusBadge, useToast } from "@/components/ui";
import { getErrorMessage } from "@/api/errorUtils";
import { displayDate, leadApi, nextStatus, statusLabel, type Lead } from "../api/leadApi";
import LeadAccess from "../components/LeadAccess";
import { LeadResource } from "../components/LeadResource";
import { useLeadResource } from "../hooks/useLeadResource";
import styles from "../components/Leads.module.css";

function Details({lead,reload}:{lead:Lead;reload:()=>void}) {
    const router = useRouter();
    const toast = useToast();
    const [busy,setBusy] = useState(false);
    const lock = useRef(false);
    const [error,setError] = useState("");
    const next = nextStatus(lead.status);
    async function advance() {
        if (!next || lock.current) return;
        lock.current = true;setBusy(true);setError("");
        try {await leadApi.update(lead._id,{status:next});toast.success("Lead status updated.");reload();}
        catch(e){setError(getErrorMessage(e));}
        finally {lock.current=false;setBusy(false);}
    }
    return <>
        <PageHeader title={lead.name} description="Lead details" backHref="/leads" backLabel="Lead directory" actions={<div className={styles.actions}>
            <Button variant="secondary" onClick={()=>router.push(`/leads/${lead._id}?view=consent`)}>Consent & removal</Button>
            {!lead.archivedAt && <Button onClick={()=>router.push(`/leads/${lead._id}/edit`)}>Edit lead</Button>}
        </div>}/>
        {lead.archivedAt && <Alert variant="warning">This lead is archived and retained for historical records. It cannot receive marketing delivery or be edited.</Alert>}
        <Card title="Lifecycle" actions={<StatusBadge status={lead.status}/>}>
            {error && <Alert variant="error">{error}</Alert>}
            {!lead.archivedAt && next ? <div className={styles.actions}><Button loading={busy} onClick={advance}>Move to {statusLabel(next)}</Button></div> :
                <p className={styles.muted}>{lead.archivedAt ? "Archived record — read only." : "This lead has reached the final lifecycle stage."}</p>}
        </Card>
        <Card title="Contact and consent">
            <dl className={styles.details}>
                <div><dt>Email</dt><dd>{lead.email}</dd></div><div><dt>Phone</dt><dd>{lead.phone||"—"}</dd></div>
                <div><dt>Interest</dt><dd>{lead.interest}</dd></div><div><dt>Source</dt><dd>{statusLabel(lead.source)}</dd></div>
                <div><dt>Marketing consent</dt><dd><StatusBadge status={lead.marketingConsent?"CONSENTED":"NOT_GRANTED"} label={lead.marketingConsent?"Granted":lead.unsubscribedAt?"Withdrawn":"Not granted"}/></dd></div>
                <div><dt>Consent recorded</dt><dd>{displayDate(lead.consentRecordedAt)}</dd></div><div><dt>Unsubscribed</dt><dd>{displayDate(lead.unsubscribedAt)}</dd></div>
                <div><dt>Created</dt><dd>{displayDate(lead.createdAt)}</dd></div><div><dt>Last updated</dt><dd>{displayDate(lead.updatedAt)}</dd></div>
                {lead.archivedAt&&<div><dt>Archived</dt><dd>{displayDate(lead.archivedAt)}</dd></div>}
            </dl>
        </Card>
        <Card title="Notes"><p className={styles.notesText}>{lead.notes||"No notes recorded."}</p></Card>
    </>;
}

function DetailsPage({id}:{id:string}) {
    const load = useCallback((signal:AbortSignal)=>leadApi.get(id,signal),[id]);
    const state = useLeadResource(load);
    return <div className={styles.stack}><LeadResource state={state}>{lead=><Details lead={lead} reload={state.reload}/>}</LeadResource></div>;
}
export default function LeadDetailsPage({id}:{id:string}){return <LeadAccess><DetailsPage id={id}/></LeadAccess>;}
