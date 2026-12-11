"use client";
import { useCallback } from "react";
import { useAuth } from "@/auth/AuthContext";
import { PageHeader } from "@/components/ui";
import { campaignApi } from "../api/campaignApi";
import { useCampaignResource } from "../hooks/useCampaignResource";
import { Resource } from "../components/Resource";
import CampaignForm from "../components/CampaignForm";
export default function EditCampaignPage({id}:{id:string}){const {role}=useAuth();const load=useCallback((signal:AbortSignal)=>campaignApi.get(id,signal),[id]);const state=useCampaignResource(load);const templates=useCampaignResource(campaignApi.templates);return <><PageHeader title="Edit campaign" backHref={`/campaigns/${id}`}/><Resource state={state}>{campaign=><Resource state={templates}>{data=><CampaignForm campaign={campaign} templates={data} specialist={role==="MARKETING_SPECIALIST"}/>}</Resource>}</Resource></>;}
