import TemplateDetailsPage from "@/features/campaigns/pages/TemplateDetailsPage";

type PageProps = {
    params: Promise<{
        id: string;
    }>;
};

export default async function Page({
    params
}: PageProps) {
    const { id } = await params;

    return <TemplateDetailsPage id={id} />;
}
