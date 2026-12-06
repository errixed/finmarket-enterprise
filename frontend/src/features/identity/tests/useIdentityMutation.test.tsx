import {
    describe,
    it,
    expect,
    vi
} from "vitest";

import {
    renderHook,
    act
} from "@testing-library/react";

import ApiError from "@/api/ApiError";

import {
    useIdentityMutation
} from "../hooks/useIdentityMutation";

describe("Identity mutations", () => {
    it("executes a successful operation", async () => {
        const operation = vi.fn().mockResolvedValue(
            undefined
        );

        const { result } = renderHook(
            useIdentityMutation
        );

        await act(async () => {
            expect(
                await result.current.execute(operation)
            ).toBe(true);
        });

        expect(operation).toHaveBeenCalledOnce();
        expect(result.current.pending).toBe(false);
    });

    it("preserves API error feedback", async () => {
        const operation = vi.fn().mockRejectedValue(
            new ApiError(
                "Invalid request.",
                400,
                "INVALID_REQUEST"
            )
        );

        const { result } = renderHook(
            useIdentityMutation
        );

        await act(async () => {
            expect(
                await result.current.execute(operation)
            ).toBe(false);
        });

        expect(result.current.error)
            .toBe("Invalid request.");
    });

    it("prevents duplicate submissions", async () => {
        let finish!: () => void;

        const operation = vi.fn(
            () => new Promise<void>(resolve => {
                finish = resolve;
            })
        );

        const { result } = renderHook(
            useIdentityMutation
        );

        await act(async () => {
            const first =
                result.current.execute(operation);

            const second =
                await result.current.execute(operation);

            expect(second).toBe(false);

            finish();

            await first;
        });

        expect(operation).toHaveBeenCalledOnce();
    });
});