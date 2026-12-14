"use client";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";
import { getErrorMessage, isRequestCancelled } from "@/api/errorUtils";
import { isObjectId } from "@/utils/identifiers";
import type { Role } from "@/types/auth";
import { ROLES } from "@/types/auth";
import { deliveryApi } from "../api/deliveryApi";
import type {
    DeliveryCampaignOption,
    DeliveryDetailResult,
    DeliveryListFilters,
    DeliveryListResult,
    DeliveryRecipientOption
} from "../types/delivery";

const EMPTY_CAMPAIGNS: DeliveryCampaignOption[] = [];
const EMPTY_RECIPIENTS: DeliveryRecipientOption[] = [];

type AsyncState<T> = {
    key: string | null;
    data: T | null;
    error: string | null;
};

export function useDeliveryHistory(filters: DeliveryListFilters) {
    const [reloadToken, setReloadToken] = useState(0);
    const [state, setState] = useState<AsyncState<DeliveryListResult>>({
        key: null,
        data: null,
        error: null
    });

    const filterKey = useMemo(() => JSON.stringify(filters), [filters]);
    const activeKey = `${filterKey}:${reloadToken}`;

    const reload = useCallback(() => {
        setReloadToken((prev) => prev + 1);
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        const parsedFilters: DeliveryListFilters = JSON.parse(filterKey);

        deliveryApi
            .list(parsedFilters, controller.signal)
            .then((result) => {
                if (!controller.signal.aborted) {
                    setState({
                        key: activeKey,
                        data: result,
                        error: null
                    });
                }
            })
            .catch((err) => {
                if (!controller.signal.aborted && !isRequestCancelled(err)) {
                    setState((prev) => ({
                        key: activeKey,
                        data: prev.data,
                        error: getErrorMessage(err)
                    }));
                }
            });

        return () => controller.abort();
    }, [activeKey, filterKey]);

    const isCurrent = state.key === activeKey;

    return {
        data: state.data,
        loading: !isCurrent,
        error: isCurrent ? state.error : null,
        reload
    };
}

export function useDeliveryDetail(id: string) {
    const [reloadToken, setReloadToken] = useState(0);
    const [state, setState] = useState<AsyncState<DeliveryDetailResult>>({
        key: null,
        data: null,
        error: null
    });

    const validId = isObjectId(id);
    const activeKey = validId ? `${id}:${reloadToken}` : null;

    const reload = useCallback(() => {
        setReloadToken((prev) => prev + 1);
    }, []);

    useEffect(() => {
        if (!validId || !activeKey) {
            return;
        }

        const controller = new AbortController();

        deliveryApi
            .get(id, controller.signal)
            .then((result) => {
                if (!controller.signal.aborted) {
                    setState({
                        key: activeKey,
                        data: result,
                        error: null
                    });
                }
            })
            .catch((err) => {
                if (!controller.signal.aborted && !isRequestCancelled(err)) {
                    setState({
                        key: activeKey,
                        data: null,
                        error: getErrorMessage(err)
                    });
                }
            });

        return () => controller.abort();
    }, [activeKey, id, validId]);

    if (!validId) {
        return {
            data: null,
            loading: false,
            error: "The delivery identifier is invalid.",
            reload
        };
    }

    const isCurrent = state.key === activeKey;

    return {
        data: state.data,
        loading: !isCurrent,
        error: isCurrent ? state.error : null,
        reload
    };
}

export function useAuthorizedCampaigns(role: Role | null) {
    const [state, setState] = useState<AsyncState<DeliveryCampaignOption[]>>({
        key: null,
        data: null,
        error: null
    });

    const canFetch =
        role === ROLES.ADVISOR || role === ROLES.MARKETING_SPECIALIST;
    const activeKey = canFetch ? role : null;

    useEffect(() => {
        if (!activeKey) {
            return;
        }

        const controller = new AbortController();

        deliveryApi
            .listAuthorizedCampaigns(controller.signal)
            .then((items) => {
                if (!controller.signal.aborted) {
                    setState({
                        key: activeKey,
                        data: items,
                        error: null
                    });
                }
            })
            .catch((err) => {
                if (!controller.signal.aborted && !isRequestCancelled(err)) {
                    setState({
                        key: activeKey,
                        data: EMPTY_CAMPAIGNS,
                        error: getErrorMessage(err)
                    });
                }
            });

        return () => controller.abort();
    }, [activeKey]);

    if (!activeKey) {
        return {
            campaigns: EMPTY_CAMPAIGNS,
            loading: false,
            error: null
        };
    }

    const isCurrent = state.key === activeKey;

    return {
        campaigns: isCurrent && state.data ? state.data : EMPTY_CAMPAIGNS,
        loading: !isCurrent,
        error: isCurrent ? state.error : null
    };
}

export function useEligibleRecipients(
    campaignId: string | null,
    isEmailChannel: boolean,
    role: Role | null
) {
    const [state, setState] = useState<AsyncState<DeliveryRecipientOption[]>>({
        key: null,
        data: null,
        error: null
    });

    const canFetch = Boolean(
        campaignId && isEmailChannel && role && role !== ROLES.ADMIN
    );
    const activeKey = canFetch && campaignId && role ? `${campaignId}:${role}` : null;

    useEffect(() => {
        if (!activeKey || !campaignId || !role) {
            return;
        }

        const controller = new AbortController();

        deliveryApi
            .listEligibleRecipients(campaignId, role, controller.signal)
            .then((items) => {
                if (!controller.signal.aborted) {
                    setState({
                        key: activeKey,
                        data: items,
                        error: null
                    });
                }
            })
            .catch((err) => {
                if (!controller.signal.aborted && !isRequestCancelled(err)) {
                    setState({
                        key: activeKey,
                        data: EMPTY_RECIPIENTS,
                        error: getErrorMessage(err)
                    });
                }
            });

        return () => controller.abort();
    }, [activeKey, campaignId, role]);

    if (!activeKey) {
        return {
            recipients: EMPTY_RECIPIENTS,
            loading: false,
            error: null
        };
    }

    const isCurrent = state.key === activeKey;

    return {
        recipients: isCurrent && state.data ? state.data : EMPTY_RECIPIENTS,
        loading: !isCurrent,
        error: isCurrent ? state.error : null
    };
}

export function useDeliveryMutation<TInput, TResult>(
    action: (input: TInput) => Promise<TResult>
) {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const inFlight = useRef(false);

    const run = useCallback(
        async (input: TInput): Promise<TResult | null> => {
            if (inFlight.current) {
                return null;
            }

            inFlight.current = true;
            setPending(true);
            setError(null);

            try {
                return await action(input);
            } catch (err) {
                const message = getErrorMessage(err);
                setError(message);
                throw err;
            } finally {
                inFlight.current = false;
                setPending(false);
            }
        },
        [action]
    );

    const clearError = useCallback(() => setError(null), []);

    return { run, pending, error, clearError };
}