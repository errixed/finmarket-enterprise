import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { Resource } from "../components/Resource";
import { transitions } from "../api/campaignApi";
describe("campaign resource states", () => {
    it("renders loading and retryable errors", async () => {
        const reload = vi.fn();
        const { rerender } = render(<Resource<string> state={{ data: null, loading: true, error: "", reload }}>{v => <p>{v}</p>}</Resource>);
        expect(screen.getByRole("status")).toBeInTheDocument();
        rerender(<Resource<string> state={{ data: null, loading: false, error: "Access denied", reload }}>{v => <p>{v}</p>}</Resource>);
        expect(screen.getByRole("alert")).toHaveTextContent("Access denied");
        await userEvent.click(screen.getByRole("button", { name: /retry|try again/i }));
        expect(reload).toHaveBeenCalledOnce();
    });
    it("does not offer transitions from terminal states", () => {
        expect(transitions.COMPLETED).toEqual([]);
        expect(transitions.CANCELLED).toEqual([]);
    });
});
