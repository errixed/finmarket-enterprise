"use client";

import {
    useRef,
    useState
} from "react";

import { getErrorMessage } from "@/api/errorUtils";

export function useIdentityMutation() {
    const submitting = useRef(false);

    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");

    async function execute(
        operation: () => Promise<void>
    ): Promise<boolean> {
        if (submitting.current) {
            return false;
        }

        submitting.current = true;
        setPending(true);
        setError("");

        try {
            await operation();

            return true;
        } catch (error) {
            setError(getErrorMessage(error));

            return false;
        } finally {
            submitting.current = false;
            setPending(false);
        }
    }

    return {
        execute,
        pending,
        error,
        clearError: () => setError("")
    };
}