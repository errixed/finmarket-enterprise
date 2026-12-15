"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/auth/AuthContext";
import { PageHeader, Card, StatusBadge, Button, Alert, ConfirmDialog } from "@/components/ui";
import { campaignApi, transitions, type CampaignStatus } from "../api/campaignApi";
import { useCampaignResource } from "../hooks/useCampaignResource";
import { useCampaignMutation } from "../hooks/useCampaignMutation";
import { Resource } from "../components/Resource";
import styles from "../components/Campaign.module.css";
export default function CampaignDetailsPage({id}:{id:string}){const {role}=useAuth();const load=useCallback((signal:AbortSignal)=>campaignApi.get(id,signal),[id]);const state=useCampaignResource(load);const mutation=useCampaignMutation();const [target,setTarget]=useState<CampaignStatus|null>(null);const [success,setSuccess]=useState("");
 return <div className={styles.stack}><PageHeader title="Campaign details" backHref="/campaigns"/>{success&&<Alert variant="success">{success}</Alert>}{mutation.error&&<Alert variant="error">{mutation.error}</Alert>}<Resource state={state}>{c=><><Card title={c.title}><div className={styles.stack}><StatusBadge status={c.status}/><p>{c.description}</p><p>{c.strategy} · {c.channel}</p><p>Scheduled: {c.scheduledAt?new Date(c.scheduledAt).toLocaleString():"Not scheduled"}</p>{c.activationFailure&&<Alert variant="warning">{c.activationFailure}</Alert>}<div className={styles.actions}><Link href={`/campaigns/${id}/edit`}>Edit campaign</Link><Link href={`/campaigns/${id}/audience`}>Audience</Link>{role==="ADVISOR"&&<Link href={`/campaigns/${id}/specialists`}>Specialists</Link>}{c.templateId&&<Link href={`/templates/${c.templateId}`}>Template preview</Link>}{c.status==="ACTIVE"&&<Link href={`/deliveries/create?campaignId=${encodeURIComponent(id)}`}>Create delivery</Link>}</div></div></Card>{role==="ADVISOR"&&<Card title="Lifecycle"><div className={styles.actions}>{transitions[c.status].map(s=><Button key={s} variant={s==="CANCELLED"?"danger":"secondary"} disabled={mutation.pending} onClick={()=>{setSuccess("");setTarget(s);}}>{s}</Button>)}</div></Card>}</>}</Resource><ConfirmDialog open={target!==null} title="Change campaign status?" description={`Transition to ${target??""}. Server validation applies.`} pending={mutation.pending} onClose={()=>setTarget(null)} onConfirm={async()=>{if(!target)return;const ok=await mutation.execute(async()=>{await campaignApi.update(id,{status:target});});if(ok){setTarget(null);setSuccess("Campaign updated.");state.reload();}}}/></div>;
}
