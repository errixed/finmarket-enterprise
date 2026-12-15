"use client";
import { useCallback } from "react";
import { PageHeader, Card, StatusBadge } from "@/components/ui";
import { campaignApi } from "../api/campaignApi";
import { useCampaignResource } from "../hooks/useCampaignResource";
import { Resource } from "../components/Resource";
import styles from "../components/Campaign.module.css";
export default function TemplateDetailsPage({id}:{id:string}){const load=useCallback((signal:AbortSignal)=>campaignApi.template(id,signal),[id]);const state=useCampaignResource(load);return <><PageHeader title="Template preview" backHref="/templates"/><Resource state={state}>{t=><Card title={t.name}><div className={styles.stack}><StatusBadge status={t.isActive?"ACTIVE":"INACTIVE"}/><p>{t.channel}</p><h3>{t.subject}</h3><p className={styles.preview}>{t.body}</p></div></Card>}</Resource></>;}
