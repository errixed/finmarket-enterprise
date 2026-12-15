"use client";
import { useCallback, useEffect, useState } from "react";
import { getErrorMessage, isRequestCancelled } from "@/api/errorUtils";

type Loader<T> = (signal: AbortSignal) => Promise<T>;
type Result<T> = { loader: Loader<T>; version: number; data: T | null; error: string };
export function useLeadResource<T>(load: Loader<T>) {
    const [version, setVersion] = useState(0);
    const [result, setResult] = useState<Result<T> | null>(null);
    const reload = useCallback(() => setVersion(v => v + 1), []);
    useEffect(() => {
        const controller = new AbortController();
        async function fetchData() {
            try {
                const data = await load(controller.signal);
                if (!controller.signal.aborted) setResult({loader: load, version, data, error: ""});
            } catch (error) {
                if (!controller.signal.aborted && !isRequestCancelled(error)) {
                    setResult({loader: load, version, data: null, error: getErrorMessage(error)});
                }
            }
        }
        void fetchData();
        return () => controller.abort();
    }, [load, version]);
    // Never render a previous response for a new route/filter or refresh.
    const current = result?.loader === load && result.version === version ? result : null;
    return {data: current?.data ?? null, loading: current === null, error: current?.error ?? "", reload};
}
