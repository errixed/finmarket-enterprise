import LeadsPage from "@/features/leads/pages/LeadsPage";
import LeadPipelinePage from "@/features/leads/pages/LeadPipelinePage";

type PageProps = { searchParams: Promise<{ view?: string | string[] }> };

export default async function Page({ searchParams }: PageProps) {
    const { view } = await searchParams;
    return view === "pipeline" ? <LeadPipelinePage /> : <LeadsPage />;
}
