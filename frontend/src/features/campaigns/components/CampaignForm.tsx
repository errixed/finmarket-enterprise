"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, Input, Select, Textarea, Button, Alert, useToast } from "@/components/ui";
import { campaignApi, channels, strategies, leadStatuses, type Campaign, type CampaignInput, type Template } from "../api/campaignApi";
import { options } from "./Resource";
import { useCampaignMutation } from "../hooks/useCampaignMutation";
import styles from "./Campaign.module.css";
export default function CampaignForm({ campaign, templates, specialist = false }: { campaign?: Campaign; templates: Template[]; specialist?: boolean }) {
 const router=useRouter(); const toast=useToast(); const mutation=useCampaignMutation();
 const [title,setTitle]=useState(campaign?.title??""); const [description,setDescription]=useState(campaign?.description??"");
 const [strategy,setStrategy]=useState(campaign?.strategy??strategies[0]); const [channel,setChannel]=useState(campaign?.channel??channels[0]);
 const [interests,setInterests]=useState(campaign?.audience.interests.join(", ")??""); const [selected,setSelected]=useState(campaign?.audience.leadStatuses??[]);
 const [templateId,setTemplate]=useState(campaign?.templateId??""); const [scheduleChanged,setScheduleChanged]=useState(false); const [schedule,setSchedule]=useState(()=>{if(!campaign?.scheduledAt)return "";const d=new Date(campaign.scheduledAt);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);});
 const [validation,setValidation]=useState("");
 function submit(e:FormEvent){e.preventDefault();setValidation(""); if(title.trim().length<3){setValidation("Title must contain at least three characters.");return;} const content={title,description,audience:{interests:interests.split(",").map(v=>v.trim()).filter(Boolean),leadStatuses:selected},templateId:templateId||null};
 const data: CampaignInput={...content,strategy,channel,scheduledAt:schedule?new Date(schedule).toISOString():null,status:"DRAFT"};
 void mutation.execute(async()=>{const changes= specialist?content:{...content,strategy,channel,...(!scheduleChanged?{}:{scheduledAt:data.scheduledAt})};const result=campaign?await campaignApi.update(campaign._id,changes):await campaignApi.create(data);toast.success("Campaign saved.");router.push(`/campaigns/${result.data._id}`);});}
 return <Card><form className={styles.stack} onSubmit={submit}><Input label="Title" required minLength={3} maxLength={150} value={title} onChange={e=>setTitle(e.target.value)}/><Textarea label="Description" maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)}/>{!specialist&&<><Select label="Strategy" options={options(strategies)} value={strategy} onChange={e=>setStrategy(e.target.value)}/><Select label="Channel" options={options(channels)} value={channel} onChange={e=>{setChannel(e.target.value);setTemplate("");}}/></>}
 <Input label="Interests (comma separated)" value={interests} onChange={e=>setInterests(e.target.value)}/><fieldset><legend>Lead statuses (none means all)</legend>{leadStatuses.map(s=><label key={s} className={styles.actions}><input type="checkbox" checked={selected.includes(s)} onChange={e=>setSelected(old=>e.target.checked?[...old,s]:old.filter(v=>v!==s))}/>{s}</label>)}</fieldset>
 <Select label="Template" placeholder="No template" options={templates.filter(t=>t.channel===channel&&t.isActive).map(t=>({value:t._id,label:t.name}))} value={templateId} onChange={e=>setTemplate(e.target.value)}/>{!specialist&&<Input label="Scheduled date and time" type="datetime-local" value={schedule} onChange={e=>{setSchedule(e.target.value);setScheduleChanged(true);}}/>}
 {(validation||mutation.error)&&<Alert variant="error">{validation||mutation.error}</Alert>}<div className={styles.actions}><Button type="submit" loading={mutation.pending}>Save</Button><Link href={campaign?`/campaigns/${campaign._id}`:"/campaigns"}>Cancel</Link></div></form></Card>;
}
