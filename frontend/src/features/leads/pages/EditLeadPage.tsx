import FeaturePlaceholder from "@/components/FeaturePlaceholder";

export default function EditLeadPage(    { id }: { id: string }
) {
    return (
        <FeaturePlaceholder
            title="Edit Lead"
            description="Update lead information and consent."
            owner="M2"
            backHref="/leads"
            resourceId={id}
        />
    );
}
