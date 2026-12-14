"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/auth/AuthContext";
import { PageHeader, Card, Input, Select, Textarea, Button, Alert, useToast, ErrorState } from "@/components/ui";
import { campaignApi, channels } from "../api/campaignApi";
import { options } from "../components/Resource";
import { useCampaignMutation } from "../hooks/useCampaignMutation";
import styles from "../components/Campaign.module.css";
export default function CreateTemplatePage(){const {role}=useAuth();const router=useRouter(); const toast=useToast();const mutation=useCampaignMutation();const [name,setName]=useState("");const [channel,setChannel]=useState<string>("EMAIL");const [subject,setSubject]=useState("");const [body,setBody]=useState("");if(role!=="ADVISOR")return <ErrorState message="Advisor access required."/>;return <div className={styles.stack}><PageHeader title="Create template" backHref="/templates"/><Card><form className={styles.stack} onSubmit={e=>{e.preventDefault();void mutation.execute(async()=>{const result=await campaignApi.createTemplate({name,channel,subject,body,isActive:true});toast.success("Template created.");router.push(`/templates/${result.data._id}`);});}}><Input label="Name" required minLength={2} maxLength={100} value={name} onChange={e=>setName(e.target.value)}/><Select label="Channel" options={options(channels)} value={channel} onChange={e=>setChannel(e.target.value)}/><Input label="Subject" maxLength={200} value={subject} onChange={e=>setSubject(e.target.value)}/><Textarea label="Body" required maxLength={10000} value={body} onChange={e=>setBody(e.target.value)}/>{mutation.error&&<Alert variant="error">{mutation.error}</Alert>}<div className={styles.actions}><Button type="submit" loading={mutation.pending}>Save</Button><Link href="/templates">Cancel</Link></div></form></Card></div>;}
