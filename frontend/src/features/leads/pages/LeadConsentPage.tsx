"use client";
import { useCallback, useState } from "react";
import { Alert, Button, Card, ConfirmDialog, PageHeader, StatusBadge, useToast } from "@/components/ui";
import { displayDate, leadApi, type Lead } from "../api/leadApi";
import LeadAccess from "../components/LeadAccess";
import { LeadResource } from "../components/LeadResource";
import { useLeadResource } from "../hooks/useLeadResource";
import styles from "../components/Leads.module.css";

function Consent({lead,reload}:{lead:Lead;reload:()=>void}){
    const toast=useToast();
    const [action,setAction]=useState<"withdraw"|"archive"|null>(null);
    async function confirm(){
        if(action==="withdraw"){await leadApi.update(lead._id,{marketingConsent:false});toast.success("Consent withdrawn.");}
        else if(action==="archive"){await leadApi.archive(lead._id);toast.success("Lead archived.");}
        setAction(null);reload();
    }
    return <>
        <PageHeader title="Consent and removal" description={lead.name} backHref={`/leads/${lead._id}`} backLabel="Lead details"/>
        <Card title="Marketing consent" actions={<StatusBadge status={lead.marketingConsent?"CONSENTED":"NOT_GRANTED"} label={lead.marketingConsent?"Granted":lead.unsubscribedAt?"Withdrawn":"Not granted"}/>}>
            <dl className={styles.details}><div><dt>Consent recorded</dt><dd>{displayDate(lead.consentRecordedAt)}</dd></div><div><dt>Unsubscribed</dt><dd>{displayDate(lead.unsubscribedAt)}</dd></div></dl>
            {lead.marketingConsent&&!lead.archivedAt&&<div className={styles.actions}><Button variant="danger" onClick={()=>setAction("withdraw")}>Withdraw consent</Button></div>}
        </Card>
        <Card title="Remove lead" actions={<StatusBadge status={lead.archivedAt?"ARCHIVED":"ACTIVE"}/>}>
            {lead.archivedAt ? <Alert variant="info">Archived {displayDate(lead.archivedAt)}. This record is preserved for delivery and audit history and excluded from the active directory.</Alert> : <>
                <p>Archiving excludes this lead from the active CRM and future marketing delivery without deleting historical references. An archived lead cannot be edited or restored through the CRM.</p>
                <div className={styles.actions}><Button variant="danger" onClick={()=>setAction("archive")}>Archive lead</Button></div>
            </>}
        </Card>
        <ConfirmDialog open={action!==null} title={action==="withdraw"?"Withdraw marketing consent?":"Archive this lead?"}
            description={action==="withdraw"?"New and pending marketing delivery will be blocked.":"This record will become read-only and consent will be withdrawn. Historical records are retained."}
            confirmLabel={action==="withdraw"?"Withdraw consent":"Archive lead"} onClose={()=>setAction(null)} onConfirm={confirm}/>
    </>;
}
function ConsentPage({id}:{id:string}) {
    const load=useCallback((signal:AbortSignal)=>leadApi.get(id,signal),[id]);
    const state=useLeadResource(load);
    return <div className={styles.stack}><LeadResource state={state}>{lead=><Consent lead={lead} reload={state.reload}/>}</LeadResource></div>;
}
export default function LeadConsentPage({id}:{id:string}){return <LeadAccess><ConsentPage id={id}/></LeadAccess>;}
