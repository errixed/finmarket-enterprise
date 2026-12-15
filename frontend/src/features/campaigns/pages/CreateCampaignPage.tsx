"use client";
import { useAuth } from "@/auth/AuthContext";
import { PageHeader, ErrorState } from "@/components/ui";
import { campaignApi } from "../api/campaignApi";
import { useCampaignResource } from "../hooks/useCampaignResource";
import { Resource } from "../components/Resource";
import CampaignForm from "../components/CampaignForm";
export default function CreateCampaignPage(){const {role}=useAuth();const state=useCampaignResource(campaignApi.templates);return <><PageHeader title="Create campaign" backHref="/campaigns"/>{role!=="ADVISOR"?<ErrorState message="Advisor access required."/>:<Resource state={state}>{templates=><CampaignForm templates={templates}/>}</Resource>}</>;}
