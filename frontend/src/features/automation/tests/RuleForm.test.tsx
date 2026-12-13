import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ApiError from "@/api/ApiError";

import RuleForm, { mapValidationErrors, validateRule } from "../components/RuleForm";
import { changedFields } from "../pages/EditAutomationPage";
import { renderWithToast, rule } from "./testUtils";

vi.mock("@/api/apiClient", () => ({
    // Campaign picker: unavailable here, so the form falls back to an id field.
    apiClient: { get: vi.fn().mockRejectedValue(new Error("offline")) }
}));

vi.mock("@/auth/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../api/automationApi", () => ({ automationApi: {} }));

beforeEach(() => {
    vi.clearAllMocks();
});

function renderForm(onSubmit = vi.fn().mockResolvedValue(undefined)) {
    renderWithToast(<RuleForm submitLabel="Create rule" cancelHref="/automations" onSubmit={onSubmit} />);

    return onSubmit;
}

describe("RuleForm", () => {
    it("disables email actions for campaign and delivery triggers", async () => {
        const user = userEvent.setup();
        renderForm();

        await user.selectOptions(screen.getByLabelText(/action/i), "SEND_EMAIL");
        await user.selectOptions(screen.getByLabelText(/trigger/i), "CAMPAIGN_ACTIVATED");

        const action = screen.getByLabelText(/action/i) as HTMLSelectElement;

        expect(action.value).toBe("CREATE_NOTIFICATION");
        expect(screen.getByRole("option", { name: "Send email" })).toBeDisabled();
        expect(screen.getByRole("option", { name: "Create notification" })).not.toBeDisabled();
    });

    it("validates required fields before calling the API", async () => {
        const user = userEvent.setup();
        const onSubmit = renderForm();

        await user.click(screen.getByRole("button", { name: "Create rule" }));

        expect(await screen.findByText("Enter a rule name.")).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("requires a campaign before an email rule is enabled", () => {
        const errors = validateRule({
            ...rule(),
            action: "SEND_EMAIL",
            enabled: true,
            campaignId: null
        });

        expect(errors.campaignId).toMatch(/must name a campaign/);
    });

    it("shows backend validation messages next to the fields", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn().mockRejectedValue(
            new ApiError("name must be unique for this owner. Something else went wrong.", 400, "VALIDATION_ERROR")
        );
        renderForm(onSubmit);

        await user.type(screen.getByLabelText(/name/i), "Welcome leads");
        await user.click(screen.getByRole("button", { name: "Create rule" }));

        expect(await screen.findByText("name must be unique for this owner.")).toBeInTheDocument();
        expect(screen.getByText("Something else went wrong.")).toBeInTheDocument();
    });

    it("prevents duplicate submissions while saving", async () => {
        const user = userEvent.setup();
        let resolve: () => void = () => {};
        const onSubmit = vi.fn(() => new Promise<void>(done => { resolve = done; }));
        renderForm(onSubmit);

        await user.type(screen.getByLabelText(/name/i), "Welcome leads");
        await user.click(screen.getByRole("button", { name: "Create rule" }));

        expect(screen.getByRole("button", { name: "Create rule" })).toBeDisabled();

        await user.click(screen.getByRole("button", { name: "Create rule" }));
        resolve();

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    });
});

describe("rule form helpers", () => {
    it("maps backend sentences to fields and keeps the rest for the form", () => {
        expect(mapValidationErrors("delayMinutes must be at most 43200. trigger is required. Oops.")).toEqual({
            delayMinutes: "delayMinutes must be at most 43200.",
            trigger: "trigger is required.",
            form: "Oops."
        });
    });

    it("sends only the fields that changed", () => {
        const original = rule();

        expect(changedFields(original, {
            name: original.name,
            description: original.description,
            trigger: original.trigger,
            action: original.action,
            campaignId: original.campaignId,
            delayMinutes: 15,
            enabled: false,
            actionConfig: original.actionConfig,
            allowSpecialistToggle: original.allowSpecialistToggle
        })).toEqual({ delayMinutes: 15, enabled: false });
    });
});
