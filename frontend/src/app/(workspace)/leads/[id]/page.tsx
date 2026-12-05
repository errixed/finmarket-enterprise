import LeadDetailsPage from "@/features/leads/pages/LeadDetailsPage";

type PageProps = {
    params: Promise<{
        id: string;
    }>;
};

export default async function Page({
    params
}: PageProps) {
    const { id } = await params;

    return <LeadDetailsPage id={id} />;
}
