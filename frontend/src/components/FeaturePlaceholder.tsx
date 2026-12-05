import Link from "next/link";

import { Construction } from "lucide-react";

import {
    PageHeader,
    Card,
    EmptyState,
    Alert
} from "@/components/ui";

import styles from "./FeaturePlaceholder.module.css";

export type FeaturePlaceholderProps = {
    title: string;
    description: string;
    owner: string;
    backHref?: string;
    resourceId?: string;
};

export default function FeaturePlaceholder({
    title,
    description,
    owner,
    backHref,
    resourceId
}: FeaturePlaceholderProps) {
    return (
        <section className={styles.page}>
            <PageHeader
                title={title}
                description={description}
                backHref={backHref}
            />

            <Alert variant="info">
                This feature is awaiting its Phase III implementation.
            </Alert>

            <Card>
                <EmptyState
                    icon={<Construction size={28} />}
                    title="Feature under development"
                    description={`This page is assigned to ${owner}.`}
                    action={
                        backHref ? (
                            <Link href={backHref}>
                                Return to previous section
                            </Link>
                        ) : undefined
                    }
                />

                {resourceId && (
                    <div className={styles.resource}>
                        <span>Resource identifier</span>
                        <strong>{resourceId}</strong>
                    </div>
                )}
            </Card>
        </section>
    );
}