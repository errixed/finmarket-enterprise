import EditLeadPage from "@/features/leads/pages/EditLeadPage";

type PageProps = {
    params: Promise<{
        id: string;
    }>;
};

export default async function Page({
    params
}: PageProps) {
    const { id } = await params;

    return <EditLeadPage id={id} />;
}
