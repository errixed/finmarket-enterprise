import FeaturePlaceholder from "@/components/FeaturePlaceholder";

export default function AutomationDetailsPage(    { id }: { id: string }
) {
    return (
        <FeaturePlaceholder
            title="Automation Details"
            description="Review automation rule configuration."
            owner="M5"
            backHref="/automations"
            resourceId={id}
        />
    );
}
