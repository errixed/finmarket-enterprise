import EditCampaignPage from "@/features/campaigns/pages/EditCampaignPage";

type PageProps = {
    params: Promise<{
        id: string;
    }>;
};

export default async function Page({
    params
}: PageProps) {
    const { id } = await params;

    return <EditCampaignPage id={id} />;
}
