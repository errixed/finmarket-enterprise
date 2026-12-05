import AdvisorDetailsPage from "@/features/identity/pages/AdvisorDetailsPage";

type PageProps = {
    params: Promise<{
        id: string;
    }>;
};

export default async function Page({
    params
}: PageProps) {
    const { id } = await params;

    return <AdvisorDetailsPage key={id} id={id} />;
}
