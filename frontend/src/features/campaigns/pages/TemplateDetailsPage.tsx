import FeaturePlaceholder from "@/components/FeaturePlaceholder";

export default function TemplateDetailsPage(    { id }: { id: string }
) {
    return (
        <FeaturePlaceholder
            title="Template Details"
            description="View marketing template content."
            owner="M3"
            backHref="/templates"
            resourceId={id}
        />
    );
}
