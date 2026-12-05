import FeaturePlaceholder from "@/components/FeaturePlaceholder";

export default function EditCampaignPage(    { id }: { id: string }
) {
    return (
        <FeaturePlaceholder
            title="Edit Campaign"
            description="Update permitted campaign information."
            owner="M3"
            backHref="/campaigns"
            resourceId={id}
        />
    );
}
