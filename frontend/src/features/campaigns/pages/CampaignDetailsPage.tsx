import FeaturePlaceholder from "@/components/FeaturePlaceholder";

export default function CampaignDetailsPage(    { id }: { id: string }
) {
    return (
        <FeaturePlaceholder
            title="Campaign Details"
            description="Review campaign information and lifecycle."
            owner="M3"
            backHref="/campaigns"
            resourceId={id}
        />
    );
}
