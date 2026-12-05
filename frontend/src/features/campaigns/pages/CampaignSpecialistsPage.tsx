import FeaturePlaceholder from "@/components/FeaturePlaceholder";

export default function CampaignSpecialistsPage(    { id }: { id: string }
) {
    return (
        <FeaturePlaceholder
            title="Campaign Specialists"
            description="Manage campaign specialist assignments."
            owner="M3"
            backHref="/campaigns"
            resourceId={id}
        />
    );
}
