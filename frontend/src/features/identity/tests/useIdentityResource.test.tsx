import {
    describe,
    it,
    expect,
    vi
} from "vitest";

import {
    renderHook,
    waitFor,
    act
} from "@testing-library/react";

import ApiError from "@/api/ApiError";

import {
    useIdentityResource
} from "../hooks/useIdentityResource";

describe("Identity resource loading", () => {
    it("loads records successfully", async () => {
        const loader = vi.fn().mockResolvedValue({
            data: ["record"]
        });

        const { result } = renderHook(() =>
            useIdentityResource<string[]>(loader)
        );

        await waitFor(() => {
            expect(result.current.loading).toBe(false);
        });

        expect(result.current.data).toEqual(["record"]);
        expect(result.current.error).toBe("");
    });

    it("displays API errors", async () => {
        const loader = vi.fn().mockRejectedValue(
            new ApiError(
                "Access denied.",
                403,
                "FORBIDDEN"
            )
        );

        const { result } = renderHook(() =>
            useIdentityResource<string[]>(loader)
        );

        await waitFor(() => {
            expect(result.current.error)
                .toBe("Access denied.");
        });

        expect(result.current.loading).toBe(false);
    });

    it("reloads after a failed request", async () => {
        const loader = vi.fn()
            .mockRejectedValueOnce(
                new ApiError(
                    "Service unavailable.",
                    503,
                    "UNAVAILABLE"
                )
            )
            .mockResolvedValueOnce({
                data: ["record"]
            });

        const { result } = renderHook(() =>
            useIdentityResource<string[]>(loader)
        );

        await waitFor(() => {
            expect(result.current.error)
                .toBe("Service unavailable.");
        });

        act(() => {
            result.current.reload();
        });

        await waitFor(() => {
            expect(result.current.data)
                .toEqual(["record"]);
        });

        expect(loader).toHaveBeenCalledTimes(2);
    });

    it("aborts obsolete requests when unmounted", () => {
        const loader = vi.fn(
            (signal: AbortSignal) => {
                expect(signal.aborted).toBe(false);

                return new Promise<{ data: string[] }>(
                    () => {}
                );
            }
        );

        const { unmount } = renderHook(() =>
            useIdentityResource(loader)
        );

        const signal = loader.mock.calls[0][0];

        unmount();

        expect(signal.aborted).toBe(true);
    });
});