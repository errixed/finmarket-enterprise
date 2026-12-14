import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/components/ui";
import { ROLES, type Role } from "@/types/auth";
import type {
    DeliveryCampaignOption,
    DeliveryJob,
    DeliveryListResult,
    SafeProviderStatus
} from "../types/delivery";

const pushMock = vi.fn();
let searchParamsString = "";

vi.mock("next/navigation", () => ({
    useRouter: () => ({
        push: pushMock,
        replace: vi.fn(),
        back: vi.fn()
    }),
    useSearchParams: () => new URLSearchParams(searchParamsString)
}));

let mockRole: Role = ROLES.ADVISOR;

vi.mock("@/auth/AuthContext", () => ({
    useAuth: () => ({
        status: "authenticated",
        user: {
            id: "65f000000000000000000001",
            name: "Test User",
            email: "user@example.com",
            role: mockRole,
            isActive: true,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z"
        },
        advisorId:
            mockRole === ROLES.ADVISOR ? "65f000000000000000000010" : null,
        role: mockRole,
        permissions: [],
        isAuthenticated: true,
        login: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
        hasRole: (...roles: Role[]) => roles.includes(mockRole),
        hasPermission: () => true
    })
}));

const deliveryApiMock = {
    list: vi.fn(),
    get: vi.fn(),
    queue: vi.fn(),
    process: vi.fn(),
    retry: vi.fn(),
    listAuthorizedCampaigns: vi.fn(),
    listEligibleRecipients: vi.fn(),
    getTemplate: vi.fn()
};

vi.mock("../api/deliveryApi", () => ({
    deliveryApi: deliveryApiMock
}));

const { default: DeliveriesPage } = await import("../pages/DeliveriesPage");
const { default: CreateDeliveryPage } = await import(
    "../pages/CreateDeliveryPage"
);
const { default: DeliveryDetailsPage } = await import(
    "../pages/DeliveryDetailsPage"
);

const PROVIDER_STATUS: SafeProviderStatus = {
    email: {
        provider: "MOCK_EMAIL",
        mode: "MOCK",
        simulated: true,
        configured: true
    },
    facebook: {
        provider: "MOCK_FACEBOOK",
        mode: "MOCK",
        simulated: true,
        configured: true
    }
};

const ACTIVE_EMAIL_CAMPAIGN: DeliveryCampaignOption = {
    _id: "65f000000000000000000101",
    title: "Retirement Q4 Email",
    channel: "EMAIL",
    status: "ACTIVE",
    templateId: "65f000000000000000000201",
    scheduledAt: null
};

const ACTIVE_FACEBOOK_CAMPAIGN: DeliveryCampaignOption = {
    _id: "65f000000000000000000102",
    title: "Market Update Facebook",
    channel: "FACEBOOK",
    status: "ACTIVE",
    templateId: null,
    scheduledAt: null
};

const makeJob = (overrides: Partial<DeliveryJob> = {}): DeliveryJob => ({
    _id: "65f000000000000000000301",
    advisorId: "65f000000000000000000010",
    campaignId: ACTIVE_EMAIL_CAMPAIGN._id,
    leadId: "65f000000000000000000401",
    createdByUserId: "65f000000000000000000001",
    channel: "EMAIL",
    recipientEmail: "client@example.com",
    recipientSummary: "client@example.com",
    content: {
        subject: "Quarterly Portfolio Review",
        body: "Hello, your quarterly portfolio review is ready."
    },
    deliveryStatus: "PENDING",
    provider: "MOCK_EMAIL",
    scheduledAt: null,
    processingStartedAt: null,
    lastAttemptAt: null,
    sentAt: null,
    providerMessageId: null,
    attempts: 0,
    errorMessage: null,
    outcomeUncertain: false,
    idempotencyKey: null,
    simulated: true,
    createdAt: "2026-12-10T15:00:00.000Z",
    updatedAt: "2026-12-10T15:00:00.000Z",
    ...overrides
});

const makeListResult = (
    items: DeliveryJob[]
): DeliveryListResult => ({
    items,
    pagination: {
        page: 1,
        limit: 10,
        total: items.length,
        totalPages: 1
    },
    statusCounts: {
        PENDING: items.filter((i) => i.deliveryStatus === "PENDING").length,
        PROCESSING: items.filter((i) => i.deliveryStatus === "PROCESSING")
            .length,
        SENT: items.filter((i) => i.deliveryStatus === "SENT").length,
        FAILED: items.filter((i) => i.deliveryStatus === "FAILED").length,
        CANCELLED: items.filter((i) => i.deliveryStatus === "CANCELLED").length
    },
    providerStatus: PROVIDER_STATUS
});

function renderWithProviders(ui: React.ReactElement) {
    return render(<ToastProvider>{ui}</ToastProvider>);
}

beforeEach(() => {
    vi.clearAllMocks();
    mockRole = ROLES.ADVISOR;
    searchParamsString = "";
    deliveryApiMock.listAuthorizedCampaigns.mockResolvedValue([
        ACTIVE_EMAIL_CAMPAIGN,
        ACTIVE_FACEBOOK_CAMPAIGN
    ]);
});

describe("DeliveriesPage", () => {
    it("renders Advisor overview, provider banner, and processes a PENDING delivery via confirm dialog", async () => {
        const user = userEvent.setup();
        const pendingJob = makeJob();
        const sentJob = makeJob({
            deliveryStatus: "SENT",
            attempts: 1,
            sentAt: "2026-12-10T15:05:00.000Z",
            providerMessageId: "mock-email-123"
        });

        deliveryApiMock.list
            .mockResolvedValueOnce(makeListResult([pendingJob]))
            .mockResolvedValueOnce(makeListResult([sentJob]));
        deliveryApiMock.process.mockResolvedValue(sentJob);

        renderWithProviders(<DeliveriesPage />);

        expect(
            await screen.findByText("Retirement Q4 Email")
        ).toBeInTheDocument();
        expect(screen.getByText("client@example.com")).toBeInTheDocument();
        expect(screen.getAllByText("Simulated (Mock)")).toHaveLength(2);
        expect(screen.getByRole("link", { name: /Queue Delivery/i })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: /^Process$/i }));
        expect(
            screen.getByText("Process delivery now?")
        ).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: /Process Now/i }));

        await waitFor(() => {
            expect(deliveryApiMock.process).toHaveBeenCalledWith(pendingJob._id);
        });
    });

    it("hides raw emails and allows Specialist to retry definite FAILED jobs", async () => {
        const user = userEvent.setup();
        mockRole = ROLES.MARKETING_SPECIALIST;

        const failedJob = makeJob({
            deliveryStatus: "FAILED",
            recipientEmail: null,
            recipientSummary: "Authorized campaign lead",
            attempts: 1,
            errorMessage: "SMTP rejected recipient"
        });

        deliveryApiMock.list.mockResolvedValue(makeListResult([failedJob]));
        deliveryApiMock.retry.mockResolvedValue(
            makeJob({
                ...failedJob,
                deliveryStatus: "PENDING",
                errorMessage: null
            })
        );

        renderWithProviders(<DeliveriesPage />);

        expect(
            await screen.findByText("Authorized campaign lead")
        ).toBeInTheDocument();
        expect(
            screen.queryByText("client@example.com")
        ).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: /^Retry$/i }));
        await user.click(
            screen.getByRole("button", { name: /Return to Queue/i })
        );

        await waitFor(() => {
            expect(deliveryApiMock.retry).toHaveBeenCalledWith(failedJob._id);
        });
    });

    it("enforces strict read-only view for Admin and hides all mutation actions", async () => {
        mockRole = ROLES.ADMIN;

        const pendingJob = makeJob({
            recipientEmail: null,
            recipientSummary: "Authorized campaign lead"
        });
        const failedJob = makeJob({
            _id: "65f000000000000000000302",
            deliveryStatus: "FAILED",
            recipientEmail: null,
            recipientSummary: "Authorized campaign lead",
            attempts: 1
        });

        deliveryApiMock.list.mockResolvedValue(
            makeListResult([pendingJob, failedJob])
        );

        renderWithProviders(<DeliveriesPage />);

        expect(
            await screen.findByText("Read-only oversight mode")
        ).toBeInTheDocument();
        expect(
            screen.queryByRole("link", { name: /Queue Delivery/i })
        ).not.toBeInTheDocument();
        expect(
            screen.queryByRole("button", { name: /^Process$/i })
        ).not.toBeInTheDocument();
        expect(
            screen.queryByRole("button", { name: /^Retry$/i })
        ).not.toBeInTheDocument();
        expect(deliveryApiMock.listAuthorizedCampaigns).not.toHaveBeenCalled();
    });
});

describe("CreateDeliveryPage", () => {
    it("queues an EMAIL delivery as Specialist using the privacy-protected recipient contract", async () => {
        const user = userEvent.setup();
        mockRole = ROLES.MARKETING_SPECIALIST;

        deliveryApiMock.listEligibleRecipients.mockResolvedValue([
            {
                leadId: "65f000000000000000000401",
                label: "Eligible Lead #1 (…000401)",
                detail: "Consented campaign recipient (contact details protected)"
            }
        ]);
        const createdJob = makeJob({
            _id: "65f000000000000000000999",
            recipientEmail: null,
            recipientSummary: "Authorized campaign lead"
        });
        deliveryApiMock.queue.mockResolvedValue(createdJob);

        renderWithProviders(<CreateDeliveryPage />);

        const campaignSelect = await screen.findByLabelText(/Active Campaign/i);
        await user.selectOptions(campaignSelect, ACTIVE_EMAIL_CAMPAIGN._id);

        expect(
            await screen.findByText("Privacy-protected recipient selection")
        ).toBeInTheDocument();

        const recipientSelect = await screen.findByLabelText(
            /Eligible Recipient/i
        );
        await user.selectOptions(recipientSelect, "65f000000000000000000401");

        await user.type(
            screen.getByLabelText(/Email Subject/i),
            "Specialist Campaign Note"
        );
        await user.type(
            screen.getByLabelText(/Message Body/i),
            "Authorized outreach message."
        );

        await user.click(
            screen.getByRole("button", { name: /Queue Delivery/i })
        );

        await waitFor(() => {
            expect(deliveryApiMock.queue).toHaveBeenCalledWith({
                campaignId: ACTIVE_EMAIL_CAMPAIGN._id,
                channel: "EMAIL",
                leadId: "65f000000000000000000401",
                content: {
                    subject: "Specialist Campaign Note",
                    body: "Authorized outreach message."
                },
                scheduledAt: null,
                idempotencyKey: null
            });
            expect(pushMock).toHaveBeenCalledWith(
                `/deliveries/${createdJob._id}`
            );
        });
    });

    it("hides lead selector and subject for FACEBOOK campaigns and queues cleanly", async () => {
        const user = userEvent.setup();
        const createdJob = makeJob({
            _id: "65f000000000000000000998",
            campaignId: ACTIVE_FACEBOOK_CAMPAIGN._id,
            channel: "FACEBOOK",
            leadId: null,
            recipientEmail: null,
            recipientSummary: "Configured Facebook Page"
        });
        deliveryApiMock.queue.mockResolvedValue(createdJob);

        renderWithProviders(<CreateDeliveryPage />);

        const campaignSelect = await screen.findByLabelText(/Active Campaign/i);
        await user.selectOptions(campaignSelect, ACTIVE_FACEBOOK_CAMPAIGN._id);

        expect(
            await screen.findByText("Facebook Page target")
        ).toBeInTheDocument();
        expect(
            screen.queryByLabelText(/Eligible Recipient/i)
        ).not.toBeInTheDocument();
        expect(
            screen.queryByLabelText(/Email Subject/i)
        ).not.toBeInTheDocument();

        await user.type(
            screen.getByLabelText(/Facebook Post Body/i),
            "Q4 market insights are now live."
        );
        await user.click(
            screen.getByRole("button", { name: /Queue Delivery/i })
        );

        await waitFor(() => {
            expect(deliveryApiMock.queue).toHaveBeenCalledWith({
                campaignId: ACTIVE_FACEBOOK_CAMPAIGN._id,
                channel: "FACEBOOK",
                leadId: null,
                content: {
                    subject: "",
                    body: "Q4 market insights are now live."
                },
                scheduledAt: null,
                idempotencyKey: null
            });
        });
    });
});

describe("DeliveryDetailsPage", () => {
    it("blocks Retry and warns when provider outcome is uncertain", async () => {
        const uncertainJob = makeJob({
            deliveryStatus: "FAILED",
            attempts: 1,
            outcomeUncertain: true,
            errorMessage: "SMTP socket timed out"
        });

        deliveryApiMock.get.mockResolvedValue({
            job: uncertainJob,
            providerStatus: PROVIDER_STATUS
        });

        renderWithProviders(<DeliveryDetailsPage id={uncertainJob._id} />);

        expect(
            await screen.findByText(
                "Uncertain provider outcome — retry blocked"
            )
        ).toBeInTheDocument();
        expect(screen.getByText("SMTP socket timed out")).toBeInTheDocument();
        expect(
            screen.queryByRole("button", { name: /Retry Delivery/i })
        ).not.toBeInTheDocument();
    });

    it("blocks Process and shows future schedule notice before scheduledAt", async () => {
        const futureJob = makeJob({
            deliveryStatus: "PENDING",
            scheduledAt: "2099-06-15T14:00:00.000Z"
        });

        deliveryApiMock.get.mockResolvedValue({
            job: futureJob,
            providerStatus: PROVIDER_STATUS
        });

        renderWithProviders(<DeliveryDetailsPage id={futureJob._id} />);

        expect(
            await screen.findByText("Scheduled for future delivery")
        ).toBeInTheDocument();
        expect(
            screen.queryByRole("button", { name: /Process Delivery/i })
        ).not.toBeInTheDocument();
    });

    it("shows read-only view with no mutation buttons for Admin", async () => {
        mockRole = ROLES.ADMIN;
        const pendingJob = makeJob({
            recipientEmail: null,
            recipientSummary: "Authorized campaign lead"
        });

        deliveryApiMock.get.mockResolvedValue({
            job: pendingJob,
            providerStatus: PROVIDER_STATUS
        });

        renderWithProviders(<DeliveryDetailsPage id={pendingJob._id} />);

        expect(
            await screen.findByText("Read-only oversight view")
        ).toBeInTheDocument();
        expect(
            screen.queryByRole("button", { name: /Process Delivery/i })
        ).not.toBeInTheDocument();
        expect(
            screen.queryByRole("button", { name: /Retry Delivery/i })
        ).not.toBeInTheDocument();
    });
});