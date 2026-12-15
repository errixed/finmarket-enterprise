import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LeadResource } from "../components/LeadResource";
import { nextStatus } from "../api/leadApi";

describe("Lead resource",()=>{
    it("renders a loading state and does not display cached private data",()=>{
        render(<LeadResource state={{data:"private record",loading:true,error:"",reload:()=>{}}}>{data=><p>{data}</p>}</LeadResource>);
        expect(screen.getByRole("status")).toHaveTextContent("Loading leads");
        expect(screen.queryByText("private record")).not.toBeInTheDocument();
    });
    it("renders denied errors and supports retry",async()=>{
        const reload=vi.fn();
        render(<LeadResource<string> state={{data:null,loading:false,error:"Access denied",reload}}>{data=><p>{data}</p>}</LeadResource>);
        expect(screen.getByRole("alert")).toHaveTextContent("Access denied");
        await userEvent.click(screen.getByRole("button",{name:"Try again"}));
        expect(reload).toHaveBeenCalledOnce();
    });
    it("permits only the next forward stage",()=>{
        expect(nextStatus("NEW")).toBe("CONTACTED");
        expect(nextStatus("CONTACTED")).toBe("CONSULTATION_REQUESTED");
        expect(nextStatus("CONSULTATION_REQUESTED")).toBe("CONVERTED");
        expect(nextStatus("CONVERTED")).toBeUndefined();
    });
});
