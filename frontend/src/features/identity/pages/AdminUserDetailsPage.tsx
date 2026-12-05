import FeaturePlaceholder from "@/components/FeaturePlaceholder";

export default function AdminUserDetailsPage(    { id }: { id: string }
) {
    return (
        <FeaturePlaceholder
            title="User Details"
            description="View user information and access permissions."
            owner="M1"
            backHref="/admin/users"
            resourceId={id}
        />
    );
}
