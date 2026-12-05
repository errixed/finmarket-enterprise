import CampaignSpecialistsPage from "@/features/campaigns/pages/CampaignSpecialistsPage";

type PageProps = {
    params: Promise<{
        id: string;
    }>;
};

export default async function Page({
    params
}: PageProps) {
    const { id } = await params;

    return <CampaignSpecialistsPage id={id} />;
}
