import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LeadForm from "../components/LeadForm";
import ApiError from "@/api/ApiError";

describe("LeadForm", () => {
    it("defaults consent off and validates required fields", async () => {
        const onSave = vi.fn(async () => {});
        render(<LeadForm onSave={onSave} onCancel={() => {}}/>);
        expect(screen.getByRole("checkbox")).not.toBeChecked();
        await userEvent.click(screen.getByRole("button",{name:"Save lead"}));
        expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
        expect(onSave).not.toHaveBeenCalled();
    });

    it("submits synthetic lead details and surfaces duplicate email feedback", async () => {
        const onSave = vi.fn(async () => {throw new ApiError("A lead with this email already exists for this advisor.",409,"DUPLICATE_LEAD");});
        render(<LeadForm onSave={onSave} onCancel={() => {}}/>);
        await userEvent.type(screen.getByLabelText(/Full name/),"Example Person");
        await userEvent.type(screen.getByLabelText(/Email/),"person@example.com");
        await userEvent.type(screen.getByLabelText(/Interest/),"Retirement");
        await userEvent.click(screen.getByRole("button",{name:"Save lead"}));
        await waitFor(()=>expect(onSave).toHaveBeenCalledWith(expect.objectContaining({name:"Example Person",email:"person@example.com",interest:"Retirement",marketingConsent:false})));
        expect(await screen.findByText("A lead with this email already exists for this advisor.")).toBeInTheDocument();
    });
});
