"use client";
import type { ReactNode } from "react";
import { LoadingState, ErrorState } from "@/components/ui";
export function Resource<T>({ state, children }: { state: { data: T | null; loading: boolean; error: string; reload: () => void }; children: (data: T) => ReactNode }) {
 if (state.loading) return <LoadingState />;
 if (state.error || state.data === null) return <ErrorState message={state.error || "No data returned."} onRetry={state.reload} />;
 return <>{children(state.data)}</>;
}
export const options = (values: readonly string[]) => values.map(value => ({ value, label: value.replaceAll("_", " ") }));
