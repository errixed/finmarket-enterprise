import { Suspense } from "react";

import LoginPage from "@/features/identity/pages/LoginPage";
import { LoadingState } from "@/components/ui";

export default function Page() {
    return (
        <Suspense
            fallback={
                <LoadingState message="Loading sign in..." />
            }
        >
            <LoginPage />
        </Suspense>
    );
}