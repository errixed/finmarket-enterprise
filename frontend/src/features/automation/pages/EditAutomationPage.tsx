import FeaturePlaceholder from "@/components/FeaturePlaceholder";

export default function EditAutomationPage(    { id }: { id: string }
) {
    return (
        <FeaturePlaceholder
            title="Edit Automation"
            description="Update permitted automation rule settings."
            owner="M5"
            backHref="/automations"
            resourceId={id}
        />
    );
}
