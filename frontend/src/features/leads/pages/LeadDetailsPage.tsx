import FeaturePlaceholder from "@/components/FeaturePlaceholder";

export default function LeadDetailsPage(    { id }: { id: string }
) {
    return (
        <FeaturePlaceholder
            title="Lead Details"
            description="View lead information and lifecycle status."
            owner="M2"
            backHref="/leads"
            resourceId={id}
        />
    );
}
