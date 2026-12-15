import LeadDetailsPage from "@/features/leads/pages/LeadDetailsPage";
import LeadConsentPage from "@/features/leads/pages/LeadConsentPage";

type PageProps = {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ view?: string | string[] }>;
};

export default async function Page({ params, searchParams }: PageProps) {
    const [{ id }, { view }] = await Promise.all([params, searchParams]);
    return view === "consent" ? <LeadConsentPage id={id} /> : <LeadDetailsPage id={id} />;
}
