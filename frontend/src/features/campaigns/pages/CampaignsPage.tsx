"use client";
import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/auth/AuthContext";
import { Card, PageHeader, Input, Select, Button, DataTable, Pagination, StatusBadge } from "@/components/ui";
import { campaignApi, statuses, type Campaign } from "../api/campaignApi";
import { useCampaignResource } from "../hooks/useCampaignResource";
import { Resource, options } from "../components/Resource";
import styles from "../components/Campaign.module.css";
export default function CampaignsPage() {
 const { role } = useAuth(); const state = useCampaignResource(campaignApi.list);
 const [search,setSearch] = useState(""); const [status,setStatus] = useState(""); const [page,setPage] = useState(1);
 return <div className={styles.stack}><PageHeader title="Campaigns" description="Manage authorized marketing campaigns." actions={role === "ADVISOR" && <Link href="/campaigns/create">Create campaign</Link>} />
 <Card><div className={styles.actions}><Input label="Search" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/><Select label="Status" placeholder="All statuses" options={options(statuses)} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}/><Button variant="secondary" onClick={()=>{setSearch("");setStatus("");setPage(1);}}>Reset</Button></div></Card>
 <Resource state={state}>{data=>{const filtered=data.filter(c=>(!status||c.status===status)&&c.title.toLowerCase().includes(search.toLowerCase()));return <Card><DataTable<Campaign> data={filtered.slice((page-1)*10,page*10)} getRowId={c=>c._id} columns={[{key:"title",header:"Title",render:c=><Link href={`/campaigns/${c._id}`}>{c.title}</Link>},{key:"strategy",header:"Strategy",render:c=>c.strategy},{key:"channel",header:"Channel",render:c=>c.channel},{key:"status",header:"Status",render:c=><StatusBadge status={c.status}/>},{key:"schedule",header:"Scheduled",render:c=>c.scheduledAt?new Date(c.scheduledAt).toLocaleString():"—"},{key:"template",header:"Template",render:c=>c.templateId?<Link href={`/templates/${c.templateId}`}>Preview</Link>:"—"}]} /><Pagination page={page} pageSize={10} total={filtered.length} onPageChange={setPage}/></Card>;}}</Resource></div>;
}
