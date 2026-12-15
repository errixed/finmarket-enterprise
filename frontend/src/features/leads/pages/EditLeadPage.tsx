"use client";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { ErrorState, PageHeader, useToast } from "@/components/ui";
import LeadAccess from "../components/LeadAccess";
import LeadForm from "../components/LeadForm";
import { LeadResource } from "../components/LeadResource";
import { leadApi } from "../api/leadApi";
import { useLeadResource } from "../hooks/useLeadResource";
import styles from "../components/Leads.module.css";

function Edit({id}: {id:string}) {
    const router = useRouter();
    const toast = useToast();
    const load = useCallback((signal: AbortSignal)=>leadApi.get(id,signal),[id]);
    const state = useLeadResource(load);
    const path = `/leads/${id}`;
    return <div className={styles.stack}>
        <PageHeader title="Edit lead" description="Update contact details and marketing consent." backHref={path} backLabel="Lead details"/>
        <LeadResource state={state}>{lead=>lead.archivedAt ? <ErrorState title="Archived lead" message="Archived leads are read-only."/> : <LeadForm key={lead._id} initial={{
            name:lead.name,email:lead.email,phone:lead.phone||"",interest:lead.interest,source:lead.source,notes:lead.notes||"",marketingConsent:lead.marketingConsent
        }} onCancel={()=>router.push(path)} onSave={async values=>{
            await leadApi.update(lead._id,values);toast.success("Lead updated.");router.push(path);
        }}/>}</LeadResource>
    </div>;
}
export default function EditLeadPage({id}:{id:string}) {return <LeadAccess><Edit id={id}/></LeadAccess>;}
