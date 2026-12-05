import AdminUserDetailsPage from "@/features/identity/pages/AdminUserDetailsPage";

type PageProps = {
    params: Promise<{
        id: string;
    }>;
};

export default async function Page({
    params
}: PageProps) {
    const { id } = await params;

    return <AdminUserDetailsPage id={id} />;
}
