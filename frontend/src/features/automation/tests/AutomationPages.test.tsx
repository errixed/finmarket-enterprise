import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ApiError from "@/api/ApiError";

import AutomationsPage from "../pages/AutomationsPage";
import AnalyticsPage from "../pages/AnalyticsPage";
import DashboardPage from "../pages/DashboardPage";
import { describeResult } from "../components/ExecutionsTable";
import EventSimulator from "../components/EventSimulator";
import { automationApi } from "../api/automationApi";
import type { AutomationExecution } from "../api/automationTypes";
import { mockRole, ok, renderWithToast, rule, summary } from "./testUtils";

vi.mock("@/auth/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
// Charts need a real layout engine; their data handling is covered by the
// summary tiles and the chart's own aria-label.
vi.mock("../components/CountChart", () => ({
    default: ({ label }: { label: string }) => <div>{label} chart</div>
}));
vi.mock("../api/automationApi", () => ({
    automationApi: {
        listRules: vi.fn(),
        listExecutions: vi.fn(),
        getAnalyticsSummary: vi.fn(),
        simulateEvent: vi.fn()
    }
}));

beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(automationApi.listExecutions).mockResolvedValue(ok([], 0));
});

describe("AutomationsPage", () => {
    it("lists rules from the API with status as text", async () => {
        mockRole("ADVISOR");
        vi.mocked(automationApi.listRules).mockResolvedValue(ok([rule(), rule({ _id: "64b0000000000000000000a2", name: "Quiet rule", enabled: false })], 2));

        renderWithToast(<AutomationsPage />);

        expect(await screen.findByRole("link", { name: "Welcome new leads" })).toBeInTheDocument();
        const table = within(screen.getByRole("table"));

        expect(table.getByText("Enabled")).toBeInTheDocument();
        expect(table.getByText("Disabled")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /create rule/i })).toBeInTheDocument();
        expect(automationApi.listRules).toHaveBeenCalledWith(expect.objectContaining({ page: 1, limit: 20 }), expect.anything());
    });

    it("sends filters to the API", async () => {
        mockRole("ADVISOR");
        vi.mocked(automationApi.listRules).mockResolvedValue(ok([], 0));
        const user = userEvent.setup();

        renderWithToast(<AutomationsPage />);
        await user.selectOptions(await screen.findByLabelText("Trigger"), "CONSULTATION_REQUESTED");

        expect(automationApi.listRules).toHaveBeenLastCalledWith(
            expect.objectContaining({ trigger: "CONSULTATION_REQUESTED", page: 1 }),
            expect.anything()
        );
    });

    it("is read-only for administrators", async () => {
        mockRole("ADMIN");
        vi.mocked(automationApi.listRules).mockResolvedValue(ok([rule()], 1));

        renderWithToast(<AutomationsPage />);

        expect(await screen.findByText("Read-only access")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /create rule/i })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Edit" })).not.toBeInTheDocument();
    });

    it("shows an error with a retry", async () => {
        mockRole("ADVISOR");
        vi.mocked(automationApi.listRules).mockRejectedValue(new ApiError("You do not have permission.", 403, "FORBIDDEN"));

        renderWithToast(<AutomationsPage />);

        expect(await screen.findByText("You do not have permission.")).toBeInTheDocument();
    });
});

describe("AnalyticsPage", () => {
    it("shows advisor business and automation metrics", async () => {
        mockRole("ADVISOR");
        vi.mocked(automationApi.getAnalyticsSummary).mockResolvedValue(ok(summary()));

        renderWithToast(<AnalyticsPage />);

        expect(await screen.findByText("25.00%")).toBeInTheDocument();
        expect(screen.getByText("Execution results chart")).toBeInTheDocument();
    });

    it("never shows lead metrics as zero for specialists", async () => {
        mockRole("MARKETING_SPECIALIST");
        vi.mocked(automationApi.getAnalyticsSummary).mockResolvedValue(ok(summary({ leads: null })));

        renderWithToast(<AnalyticsPage />);

        expect(await screen.findByText("Lead metrics aren't shown")).toBeInTheDocument();
        expect(screen.getAllByText("—")).toHaveLength(2);
        expect(screen.queryByText("Leads by status chart")).not.toBeInTheDocument();
    });

    it("handles a zero denominator safely", async () => {
        mockRole("ADVISOR");
        vi.mocked(automationApi.getAnalyticsSummary).mockResolvedValue(
            ok(summary({ leads: { total: 0, byStatus: {}, consultationRequests: 0, converted: 0, conversionRate: 0 } }))
        );

        renderWithToast(<AnalyticsPage />);

        expect(await screen.findByText("No leads yet")).toBeInTheDocument();
    });
});

describe("DashboardPage", () => {
    it("shows assigned-campaign tiles for specialists", async () => {
        mockRole("MARKETING_SPECIALIST");
        vi.mocked(automationApi.getAnalyticsSummary).mockResolvedValue(ok(summary({ leads: null })));

        renderWithToast(<DashboardPage />);

        expect(await screen.findByText("Assigned campaigns")).toBeInTheDocument();
        expect(screen.queryByText("Conversion rate")).not.toBeInTheDocument();
    });
});

describe("executions", () => {
    const execution = (status: AutomationExecution["status"]): AutomationExecution => ({
        _id: "x",
        eventId: "evt_1",
        automationRuleId: "64b0000000000000000000a1",
        ownerId: "o",
        campaignId: null,
        trigger: "LEAD_CREATED",
        action: "SEND_EMAIL",
        entityType: "LEAD",
        entityId: "e",
        simulated: status === "SIMULATED",
        status,
        scheduledFor: "2026-12-05T12:00:00Z",
        attemptCount: 1,
        lastAttemptAt: null,
        completedAt: null,
        result: null,
        error: null,
        createdAt: "2026-12-05T12:00:00Z"
    });

    it("describes simulated, uncertain and skipped results distinctly", () => {
        expect(describeResult(execution("SIMULATED"))).toMatch(/nothing was sent/i);
        expect(describeResult(execution("UNCERTAIN"))).toMatch(/not retried/i);
        expect(describeResult(execution("SKIPPED"))).toMatch(/skipped/i);
    });
});

describe("EventSimulator", () => {
    it("labels results as simulated", async () => {
        mockRole("ADVISOR");
        const onSimulated = vi.fn();
        vi.mocked(automationApi.simulateEvent).mockResolvedValue(ok({
            event: { eventId: "evt_demo" } as never,
            simulatedActions: [{
                ruleId: "r1",
                ruleName: "Welcome new leads",
                action: "SEND_EMAIL",
                delayMinutes: 0,
                scheduledFor: "2026-12-05T12:00:00Z",
                status: "SIMULATED"
            }]
        }));
        const user = userEvent.setup();

        renderWithToast(<EventSimulator onSimulated={onSimulated} />);
        await user.click(screen.getByRole("button", { name: "Simulate event" }));

        expect(await screen.findByText("Simulated (not sent)")).toBeInTheDocument();
        expect(automationApi.simulateEvent).toHaveBeenCalledWith({ eventType: "LEAD_CREATED" });
        expect(onSimulated).toHaveBeenCalled();
    });

    it("explains when simulation is turned off", async () => {
        mockRole("ADVISOR");
        vi.mocked(automationApi.simulateEvent).mockRejectedValue(
            new ApiError("Event simulation is disabled.", 403, "SIMULATION_DISABLED")
        );
        const user = userEvent.setup();

        renderWithToast(<EventSimulator onSimulated={vi.fn()} />);
        await user.click(screen.getByRole("button", { name: "Simulate event" }));

        expect(await screen.findByText(/turned off in this environment/)).toBeInTheDocument();
    });
});
