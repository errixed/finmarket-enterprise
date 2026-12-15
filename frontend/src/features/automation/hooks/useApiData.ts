"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { getErrorMessage, isRequestCancelled } from "@/api/errorUtils";
import ApiError from "@/api/ApiError";

import type { ApiSuccess, Pagination } from "@/types/api";

export type ApiDataState<T> = {
    data: T | null;
    pagination: Pagination | null;
    loading: boolean;
    error: string | null;
    status: number | null;
    reload: () => void;
};

type Settled<T> = {
    requestKey: string;
    data: T | null;
    pagination: Pagination | null;
    error: string | null;
    status: number | null;
};

// Loads one API resource. Re-runs when `key` changes, cancels the previous
// request, and exposes reload() so pages can refresh after a mutation.
// The last data stays visible while a new request is loading.
export function useApiData<T>(
    load: (signal: AbortSignal) => Promise<ApiSuccess<T>>,
    key: string
): ApiDataState<T> {
    const [attempt, setAttempt] = useState(0);
    const [settled, setSettled] = useState<Settled<T>>({
        requestKey: "",
        data: null,
        pagination: null,
        error: null,
        status: null
    });

    const loadRef = useRef(load);
    const requestKey = `${key}#${attempt}`;

    useEffect(() => {
        loadRef.current = load;
    });

    useEffect(() => {
        const controller = new AbortController();

        loadRef.current(controller.signal)
            .then(response => {
                setSettled({
                    requestKey,
                    data: response.data,
                    pagination: response.pagination ?? null,
                    error: null,
                    status: null
                });
            })
            .catch(caught => {
                if (isRequestCancelled(caught)) return;

                setSettled(previous => ({
                    ...previous,
                    requestKey,
                    error: getErrorMessage(caught),
                    status: caught instanceof ApiError ? caught.status : null
                }));
            });

        return () => controller.abort();
    }, [requestKey]);

    const reload = useCallback(() => setAttempt(value => value + 1), []);
    const loading = settled.requestKey !== requestKey;

    return {
        data: settled.data,
        pagination: settled.pagination,
        loading,
        error: loading ? null : settled.error,
        status: loading ? null : settled.status,
        reload
    };
}
