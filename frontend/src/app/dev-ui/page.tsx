import { notFound } from "next/navigation";

import UIReferencePage from "@/components/examples/UIReferencePage";

export const dynamic = "force-dynamic";

export default function Page() {
    if (process.env.NODE_ENV === "production") {
        notFound();
    }

    return <UIReferencePage />;
}