"use client";
import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/auth/AuthContext";
import { PageHeader, Card, DataTable, Input, Select, StatusBadge, Pagination } from "@/components/ui";
import { campaignApi, channels } from "../api/campaignApi";
import { useCampaignResource } from "../hooks/useCampaignResource";
import { Resource, options } from "../components/Resource";
import styles from "../components/Campaign.module.css";
export default function TemplatesPage(){const {role}=useAuth();const state=useCampaignResource(campaignApi.templates);const [search,setSearch]=useState("");const [channel,setChannel]=useState("");const [page,setPage]=useState(1);return <div className={styles.stack}><PageHeader title="Templates" actions={role==="ADVISOR"&&<Link href="/templates/create">Create template</Link>}/><Card><div className={styles.actions}><Input label="Search" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/><Select label="Channel" placeholder="All channels" options={options(channels)} value={channel} onChange={e=>{setChannel(e.target.value);setPage(1);}}/></div></Card><Resource state={state}>{data=>{const filtered=data.filter(t=>(!channel||t.channel===channel)&&t.name.toLowerCase().includes(search.toLowerCase()));return <Card><DataTable data={filtered.slice((page-1)*10,page*10)} getRowId={t=>t._id} columns={[{key:"name",header:"Name",render:t=><Link href={`/templates/${t._id}`}>{t.name}</Link>},{key:"channel",header:"Channel",render:t=>t.channel},{key:"subject",header:"Subject",render:t=>t.subject||"—"},{key:"body",header:"Body",render:t=>t.body.slice(0,100)},{key:"status",header:"Status",render:t=><StatusBadge status={t.isActive?"ACTIVE":"INACTIVE"}/>}]}/><Pagination page={page} pageSize={10} total={filtered.length} onPageChange={setPage}/></Card>;}}</Resource></div>;}
