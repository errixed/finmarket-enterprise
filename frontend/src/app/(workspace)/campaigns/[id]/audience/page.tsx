import CampaignAudiencePage from "@/features/campaigns/pages/CampaignAudiencePage";

type PageProps = {
    params: Promise<{
        id: string;
    }>;
};

export default async function Page({
    params
}: PageProps) {
    const { id } = await params;

    return <CampaignAudiencePage id={id} />;
}
