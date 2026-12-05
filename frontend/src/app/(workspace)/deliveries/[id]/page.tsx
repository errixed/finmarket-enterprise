import DeliveryDetailsPage from "@/features/delivery/pages/DeliveryDetailsPage";

type PageProps = {
    params: Promise<{
        id: string;
    }>;
};

export default async function Page({
    params
}: PageProps) {
    const { id } = await params;

    return <DeliveryDetailsPage id={id} />;
}
