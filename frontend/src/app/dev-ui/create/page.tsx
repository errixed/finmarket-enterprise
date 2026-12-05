import { notFound } from "next/navigation";

import FormReferencePage from "@/components/examples/FormReferencePage";

export const dynamic = "force-dynamic";

export default function Page() {
    if (process.env.NODE_ENV === "production") {
        notFound();
    }

    return <FormReferencePage mode="create" />;
}