"use client";

import {
    useCallback,
    useEffect,
    useState
} from "react";

import {
    getErrorMessage,
    isRequestCancelled
} from "@/api/errorUtils";

type Loader<T> = (
    signal: AbortSignal
) => Promise<{ data: T }>;

type ResourceState<T> = {
    data: T | null;
    loading: boolean;
    error: string;
};

export function useIdentityResource<T>(
    loader: Loader<T>
) {
    const [version, setVersion] = useState(0);

    const [state, setState] =
        useState<ResourceState<T>>({
            data: null,
            loading: true,
            error: ""
        });

    const reload = useCallback(() => {
        setVersion(previous => previous + 1);
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        async function load() {
            setState({
                data: null,
                loading: true,
                error: ""
            });

            try {
                const response = await loader(
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setState({
                        data: response.data,
                        loading: false,
                        error: ""
                    });
                }
            } catch (error) {
                if (
                    controller.signal.aborted ||
                    isRequestCancelled(error)
                ) {
                    return;
                }

                setState({
                    data: null,
                    loading: false,
                    error: getErrorMessage(error)
                });
            }
        }

        void load();

        return () => controller.abort();
    }, [loader, version]);

    return {
        ...state,
        reload
    };
}