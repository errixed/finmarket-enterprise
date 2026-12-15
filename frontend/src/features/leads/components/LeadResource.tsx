"use client";
import type { ReactNode } from "react";
import { ErrorState, LoadingState } from "@/components/ui";

export function LeadResource<T>({state, children}: {state: {data: T | null; loading: boolean; error: string; reload: () => void}; children: (data: T) => ReactNode}) {
    if (state.loading) return <LoadingState message="Loading leads..." />;
    if (state.error || state.data === null) return <ErrorState message={state.error || "No lead data returned."} onRetry={state.reload} />;
    return <>{children(state.data)}</>;
}
