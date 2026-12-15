"use client";
import { useRouter } from "next/navigation";
import { PageHeader, useToast } from "@/components/ui";
import LeadAccess from "../components/LeadAccess";
import LeadForm from "../components/LeadForm";
import { leadApi } from "../api/leadApi";
import styles from "../components/Leads.module.css";

function Create() {
    const router = useRouter();
    const toast = useToast();
    return <div className={styles.stack}>
        <PageHeader title="Create lead" description="Register a new prospective client. Each new lead starts in the New stage." backHref="/leads" backLabel="Lead directory"/>
        <LeadForm onCancel={()=>router.push("/leads")} onSave={async values=>{
            const lead = await leadApi.create(values);
            toast.success("Lead created.");
            router.push(`/leads/${lead._id}`);
        }}/>
    </div>;
}
export default function CreateLeadPage(){return <LeadAccess><Create/></LeadAccess>;}
