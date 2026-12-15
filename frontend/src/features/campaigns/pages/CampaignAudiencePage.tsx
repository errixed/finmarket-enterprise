"use client";
import { useCallback } from "react";
import { PageHeader, Card, DataTable } from "@/components/ui";
import { useAuth } from "@/auth/AuthContext";
import { campaignApi } from "../api/campaignApi";
import { useCampaignResource } from "../hooks/useCampaignResource";
import { Resource } from "../components/Resource";
export default function CampaignAudiencePage({id}:{id:string}){const {role}=useAuth();const load=useCallback((signal:AbortSignal)=>campaignApi.audience(id,signal),[id]);const state=useCampaignResource(load);return <><PageHeader title="Campaign audience" backHref={`/campaigns/${id}`}/><Resource state={state}>{data=><Card title={`${data.count} eligible recipients`}>{role==="ADVISOR"&&data.recipients?<DataTable data={data.recipients} getRowId={r=>r._id} columns={[{key:"name",header:"Name",render:r=>r.name},{key:"email",header:"Email",render:r=>r.email},{key:"interest",header:"Interest",render:r=>r.interest},{key:"status",header:"Status",render:r=>r.status}]}/>:<p>Only the authorized audience summary is available.</p>}</Card>}</Resource></>;}
