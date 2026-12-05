import FeaturePlaceholder from "@/components/FeaturePlaceholder";

export default function CampaignAudiencePage(    { id }: { id: string }
) {
    return (
        <FeaturePlaceholder
            title="Campaign Audience"
            description="Review the authorized campaign audience."
            owner="M3"
            backHref="/campaigns"
            resourceId={id}
        />
    );
}
