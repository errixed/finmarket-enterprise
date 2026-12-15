"use client";
import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { Alert, Button, Card, EmptyState, PageHeader, Pagination, StatusBadge, useToast } from "@/components/ui";
import { getErrorMessage } from "@/api/errorUtils";
import { leadApi, nextStatus, statuses, statusLabel, type LeadStatus, type Lead } from "../api/leadApi";
import LeadAccess from "../components/LeadAccess";
import { LeadResource } from "../components/LeadResource";
import { useLeadResource } from "../hooks/useLeadResource";
import styles from "../components/Leads.module.css";

function Column({status,version,onMoved}:{status:LeadStatus;version:number;onMoved:()=>void}) {
    const [page,setPage]=useState(1);
    const load=useCallback((signal:AbortSignal)=>leadApi.list({status,page,limit:10},signal),[status,page]);
    const state=useLeadResource(load);
    const [pending,setPending]=useState<string|null>(null);
    const [error,setError]=useState("");
    const lock=useRef(false);
    const toast=useToast();
    async function move(lead:Lead) {
        const next=nextStatus(lead.status);
        if (!next||lock.current)return;
        lock.current=true;setPending(lead._id);setError("");
        try{await leadApi.update(lead._id,{status:next});toast.success("Lead status updated.");onMoved();}
        catch(e){setError(getErrorMessage(e));}
        finally{lock.current=false;setPending(null);}
    }
    return <Card title={statusLabel(status)} actions={<StatusBadge status={status}/>} className={styles.column} data-version={version}>
        {error&&<Alert variant="error">{error}</Alert>}
        <LeadResource state={state}>{data=><div className={styles.column}>
            <span className={styles.count}>{data.pagination.total} leads</span>
            {data.records.length===0?<EmptyState title="No leads" description="No active leads in this stage."/>:data.records.map(lead=><Card key={lead._id} padding="sm">
                <div className={styles.pipelineCard}>
                    <Link className={styles.link} href={`/leads/${lead._id}`}>{lead.name}</Link>
                    <p>{lead.interest}</p>
                    <StatusBadge status={lead.marketingConsent?"CONSENTED":"NOT_GRANTED"} label={lead.marketingConsent?"Consent granted":"No consent"}/>
                    {nextStatus(lead.status)&&<Button size="sm" variant="secondary" loading={pending===lead._id} disabled={pending!==null} onClick={()=>void move(lead)}>Move to {statusLabel(nextStatus(lead.status)!)}</Button>}
                </div>
            </Card>)}
            {data.pagination.total>10&&<Pagination page={page} pageSize={10} total={data.pagination.total} onPageChange={setPage}/>}
        </div>}</LeadResource>
    </Card>;
}
function Pipeline(){
    const [version,setVersion]=useState(0);
    return <div className={styles.stack}>
        <PageHeader title="Lead pipeline" description="Advance leads one stage at a time." backHref="/leads" backLabel="Lead directory"/>
        <div className={styles.pipeline}>{statuses.map(status=><Column key={`${status}-${version}`} status={status} version={version} onMoved={()=>setVersion(v=>v+1)}/>)}</div>
    </div>;
}
export default function LeadPipelinePage(){return <LeadAccess><Pipeline/></LeadAccess>;}
