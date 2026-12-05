import EditAutomationPage from "@/features/automation/pages/EditAutomationPage";

type PageProps = {
    params: Promise<{
        id: string;
    }>;
};

export default async function Page({
    params
}: PageProps) {
    const { id } = await params;

    return <EditAutomationPage id={id} />;
}
