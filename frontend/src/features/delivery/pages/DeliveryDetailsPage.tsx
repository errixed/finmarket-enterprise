import FeaturePlaceholder from "@/components/FeaturePlaceholder";

export default function DeliveryDetailsPage(    { id }: { id: string }
) {
    return (
        <FeaturePlaceholder
            title="Delivery Details"
            description="View delivery status and processing information."
            owner="M4"
            backHref="/deliveries"
            resourceId={id}
        />
    );
}
