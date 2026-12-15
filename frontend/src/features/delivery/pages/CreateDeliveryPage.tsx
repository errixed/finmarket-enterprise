"use client";

import { Suspense, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, FileText, Send } from "lucide-react";
import {
    Alert,
    Button,
    Card,
    EmptyState,
    ErrorState,
    Input,
    LoadingState,
    Modal,
    PageHeader,
    Select,
    StatusBadge,
    Textarea,
    useToast,
    type SelectOption
} from "@/components/ui";
import { useAuth } from "@/auth/AuthContext";
import { ROUTES, routePaths } from "@/config/routes";
import { ROLES } from "@/types/auth";
import { formatDateTime } from "@/utils/formatters";
import { getErrorMessage } from "@/api/errorUtils";
import { deliveryApi } from "../api/deliveryApi";
import {
    useAuthorizedCampaigns,
    useDeliveryMutation,
    useEligibleRecipients
} from "../hooks/useDeliveries";
import styles from "../components/Delivery.module.css";

type ScheduleMode = "NOW" | "SCHEDULED";

type FormErrors = {
    campaignId?: string;
    leadId?: string;
    subject?: string;
    body?: string;
    scheduledAt?: string;
    idempotencyKey?: string;
};

function CreateDeliveryForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { role } = useAuth();
    const toast = useToast();

    const isAdmin = role === ROLES.ADMIN;
    const isSpecialist = role === ROLES.MARKETING_SPECIALIST;
    const preselectedCampaignId = searchParams.get("campaignId") ?? "";

    const {
        campaigns,
        loading: campaignsLoading,
        error: campaignsError
    } = useAuthorizedCampaigns(role);

    const activeCampaigns = useMemo(
        () => campaigns.filter((c) => c.status === "ACTIVE"),
        [campaigns]
    );

    const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
    const [leadId, setLeadId] = useState("");
    const [subject, setSubject] = useState("");
    const [body, setBody] = useState("");
    const [scheduleMode, setScheduleMode] = useState<ScheduleMode>("NOW");
    const [scheduledAtLocal, setScheduledAtLocal] = useState("");
    const [idempotencyKey, setIdempotencyKey] = useState("");
    const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
    const [templateLoading, setTemplateLoading] = useState(false);
    const [previewOpen, setPreviewOpen] = useState(false);

    const campaignId = useMemo(() => {
        if (selectedCampaignId !== null) return selectedCampaignId;
        if (
            preselectedCampaignId &&
            activeCampaigns.some((c) => c._id === preselectedCampaignId)
        ) {
            return preselectedCampaignId;
        }
        return "";
    }, [activeCampaigns, preselectedCampaignId, selectedCampaignId]);

    const selectedCampaign = useMemo(
        () => activeCampaigns.find((c) => c._id === campaignId) ?? null,
        [activeCampaigns, campaignId]
    );

    const isEmailCampaign = selectedCampaign?.channel === "EMAIL";
    const isFacebookCampaign = selectedCampaign?.channel === "FACEBOOK";

    const {
        recipients,
        loading: recipientsLoading,
        error: recipientsError
    } = useEligibleRecipients(
        selectedCampaign?._id ?? null,
        isEmailCampaign,
        role
    );

    const selectedRecipient = useMemo(
        () => recipients.find((r) => r.leadId === leadId) ?? null,
        [leadId, recipients]
    );

    const queueMutation = useDeliveryMutation(deliveryApi.queue);

    const campaignOptions = useMemo<SelectOption[]>(
        () =>
            activeCampaigns.map((c) => ({
                value: c._id,
                label: `${c.title} (${c.channel === "EMAIL" ? "Email" : "Facebook"})`
            })),
        [activeCampaigns]
    );

    const recipientOptions = useMemo<SelectOption[]>(
        () =>
            recipients.map((r) => ({
                value: r.leadId,
                label: r.detail ? `${r.label} — ${r.detail}` : r.label
            })),
        [recipients]
    );

    const handleCampaignChange = (nextId: string) => {
        setSelectedCampaignId(nextId);
        setLeadId("");
        setFieldErrors((prev) => ({
            ...prev,
            campaignId: undefined,
            leadId: undefined
        }));
        queueMutation.clearError();
    };

    const handleLoadTemplate = async () => {
        if (!selectedCampaign?.templateId || templateLoading) return;

        setTemplateLoading(true);
        try {
            const template = await deliveryApi.getTemplate(
                selectedCampaign.templateId
            );
            if (isEmailCampaign && template.subject) {
                setSubject(template.subject);
            }
            if (template.body) {
                setBody(template.body);
            }
            toast.info(`Loaded template "${template.name}".`);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setTemplateLoading(false);
        }
    };

    const validateForm = (): FormErrors => {
        const errors: FormErrors = {};

        if (!selectedCampaign) {
            errors.campaignId = "Select an active campaign.";
        }
        if (isEmailCampaign && !leadId) {
            errors.leadId = "Select an eligible consented recipient.";
        }
        if (isEmailCampaign && subject.trim().length > 200) {
            errors.subject = "Subject must be 200 characters or fewer.";
        }
        if (!body.trim()) {
            errors.body = "Message body is required.";
        } else if (body.trim().length > 10_000) {
            errors.body = "Message body must be 10,000 characters or fewer.";
        }
        if (scheduleMode === "SCHEDULED") {
            if (!scheduledAtLocal) {
                errors.scheduledAt = "Choose a scheduled date and time.";
            } else {
                const parsed = new Date(scheduledAtLocal);
                if (Number.isNaN(parsed.getTime())) {
                    errors.scheduledAt = "Enter a valid scheduled date and time.";
                } else if (parsed.getTime() <= Date.now()) {
                    errors.scheduledAt = "Scheduled time must be in the future.";
                }
            }
        }
        if (idempotencyKey.trim().length > 128) {
            errors.idempotencyKey =
                "Idempotency key must be 128 characters or fewer.";
        }

        return errors;
    };

    const handleOpenPreview = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        queueMutation.clearError();

        const errors = validateForm();
        setFieldErrors(errors);

        if (Object.keys(errors).length > 0 || !selectedCampaign) {
            return;
        }

        setPreviewOpen(true);
    };

    const handleConfirmQueue = async () => {
        if (!selectedCampaign) return;

        try {
            const created = await queueMutation.run({
                campaignId: selectedCampaign._id,
                channel: selectedCampaign.channel,
                leadId: isEmailCampaign ? leadId : null,
                content: {
                    subject: isEmailCampaign ? subject.trim() : "",
                    body: body.trim()
                },
                scheduledAt:
                    scheduleMode === "SCHEDULED" && scheduledAtLocal
                        ? new Date(scheduledAtLocal).toISOString()
                        : null,
                idempotencyKey: idempotencyKey.trim() || null
            });

            if (created) {
                setPreviewOpen(false);
                toast.success("Delivery queued successfully.");
                router.push(routePaths.deliveryDetails(created._id));
            }
        } catch {
            setPreviewOpen(false);
        }
    };

    if (isAdmin) {
        return (
            <section className={styles.page}>
                <PageHeader
                    title="Queue Delivery"
                    description="Create a new email or Facebook delivery job."
                    backHref={ROUTES.DELIVERIES}
                    backLabel="Back to Deliveries"
                />
                <Alert variant="warning" title="Read-only role">
                    Administrators have read-only oversight for deliveries and
                    cannot queue new campaign communications.
                </Alert>
            </section>
        );
    }

    return (
        <section className={styles.page}>
            <PageHeader
                title="Queue Delivery"
                description="Select an active authorized campaign, verify recipient eligibility, preview the payload, and confirm delivery."
                backHref={ROUTES.DELIVERIES}
                backLabel="Back to Deliveries"
            />

            {campaignsLoading ? (
                <Card>
                    <LoadingState message="Loading authorized campaigns..." />
                </Card>
            ) : campaignsError ? (
                <Card>
                    <ErrorState
                        title="Unable to load campaigns"
                        message={campaignsError}
                    />
                </Card>
            ) : activeCampaigns.length === 0 ? (
                <Card>
                    <EmptyState
                        title="No active campaigns available"
                        description={
                            campaigns.length > 0
                                ? "Only ACTIVE campaigns can queue deliveries. Activate a draft or scheduled campaign first."
                                : "You do not have any authorized active campaigns to queue deliveries for."
                        }
                        action={
                            <Link
                                href={ROUTES.CAMPAIGNS}
                                className={styles.linkButton}
                            >
                                View Campaigns
                            </Link>
                        }
                    />
                </Card>
            ) : (
                <Card
                    title="Delivery Configuration"
                    description="Channel eligibility, marketing consent, and campaign ownership are verified by the backend before queueing."
                >
                    <form
                        className={styles.form}
                        onSubmit={handleOpenPreview}
                        noValidate
                    >
                        {queueMutation.error && (
                            <Alert
                                variant="error"
                                title="Unable to queue delivery"
                                onDismiss={queueMutation.clearError}
                            >
                                {queueMutation.error}
                            </Alert>
                        )}

                        <section className={styles.formGrid}>
                            <Select
                                label="Active Campaign"
                                required
                                placeholder="Choose an active campaign"
                                options={campaignOptions}
                                value={campaignId}
                                error={fieldErrors.campaignId}
                                hint="Channel is locked to the selected campaign."
                                onChange={(e) => handleCampaignChange(e.target.value)}
                            />

                            {selectedCampaign && (
                                <article className={styles.metaItem}>
                                    <span className={styles.metaLabel}>
                                        Selected Channel & Status
                                    </span>
                                    <span className={styles.badgeCluster}>
                                        <StatusBadge status={selectedCampaign.status} />
                                        <StatusBadge
                                            status={selectedCampaign.channel}
                                            label={
                                                selectedCampaign.channel === "EMAIL"
                                                    ? "Email Delivery"
                                                    : "Facebook Page Post"
                                            }
                                            variant="info"
                                        />
                                    </span>
                                    {selectedCampaign.templateId && (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            icon={<FileText size={14} />}
                                            loading={templateLoading}
                                            onClick={handleLoadTemplate}
                                        >
                                            Load Campaign Template
                                        </Button>
                                    )}
                                </article>
                            )}
                        </section>

                        {isEmailCampaign && (
                            <section className={styles.form}>
                                {isSpecialist && (
                                    <Alert
                                        variant="info"
                                        title="Privacy-protected recipient selection"
                                    >
                                        Eligible consented leads are loaded from the
                                        scoped campaign recipient contract. Private
                                        lead emails remain hidden and are verified
                                        server-side at send time.
                                    </Alert>
                                )}

                                {recipientsLoading ? (
                                    <LoadingState
                                        compact
                                        message="Loading eligible consented recipients..."
                                    />
                                ) : recipientsError ? (
                                    <Alert
                                        variant="error"
                                        title="Unable to load eligible recipients"
                                    >
                                        {recipientsError}
                                    </Alert>
                                ) : recipients.length === 0 ? (
                                    <Alert
                                        variant="warning"
                                        title="No eligible consented recipients"
                                    >
                                        This campaign currently has no active,
                                        consented leads in its audience. Email
                                        delivery cannot be queued until at least one
                                        eligible lead consents.
                                    </Alert>
                                ) : (
                                    <Select
                                        label="Eligible Recipient"
                                        required
                                        placeholder="Select a consented lead"
                                        options={recipientOptions}
                                        value={leadId}
                                        error={fieldErrors.leadId}
                                        hint="Only non-archived leads with active marketing consent in this campaign's audience are listed."
                                        onChange={(e) => {
                                            setLeadId(e.target.value);
                                            setFieldErrors((prev) => ({
                                                ...prev,
                                                leadId: undefined
                                            }));
                                        }}
                                    />
                                )}
                            </section>
                        )}

                        {isFacebookCampaign && (
                            <Alert variant="info" title="Facebook Page target">
                                This delivery will publish to the configured
                                Facebook Page (META_FACEBOOK in live mode or
                                MOCK_FACEBOOK in simulation mode). No individual
                                lead recipient is required.
                            </Alert>
                        )}

                        {isEmailCampaign && (
                            <Input
                                label="Email Subject"
                                placeholder="e.g., Q4 Retirement Strategy Update"
                                maxLength={200}
                                value={subject}
                                error={fieldErrors.subject}
                                hint="Optional subject line (defaults to a standard title if omitted)."
                                onChange={(e) => {
                                    setSubject(e.target.value);
                                    setFieldErrors((prev) => ({
                                        ...prev,
                                        subject: undefined
                                    }));
                                }}
                            />
                        )}

                        <Textarea
                            label={
                                isFacebookCampaign
                                    ? "Facebook Post Body"
                                    : "Message Body"
                            }
                            required
                            rows={6}
                            maxLength={10_000}
                            placeholder={
                                isFacebookCampaign
                                    ? "Write the post content to publish to the Facebook Page..."
                                    : "Write the email message content for the recipient..."
                            }
                            value={body}
                            error={fieldErrors.body}
                            hint={`${body.trim().length.toLocaleString()} / 10,000 characters`}
                            onChange={(e) => {
                                setBody(e.target.value);
                                setFieldErrors((prev) => ({
                                    ...prev,
                                    body: undefined
                                }));
                            }}
                        />

                        <section className={styles.form}>
                            <span className={styles.metaLabel}>Delivery Timing</span>
                            <nav
                                className={styles.scheduleRow}
                                aria-label="Delivery timing options"
                            >
                                <label
                                    className={`${styles.scheduleOption} ${
                                        scheduleMode === "NOW"
                                            ? styles.scheduleOptionActive
                                            : ""
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="scheduleMode"
                                        value="NOW"
                                        checked={scheduleMode === "NOW"}
                                        onChange={() => {
                                            setScheduleMode("NOW");
                                            setScheduledAtLocal("");
                                            setFieldErrors((prev) => ({
                                                ...prev,
                                                scheduledAt: undefined
                                            }));
                                        }}
                                    />
                                    Queue for immediate processing
                                </label>

                                <label
                                    className={`${styles.scheduleOption} ${
                                        scheduleMode === "SCHEDULED"
                                            ? styles.scheduleOptionActive
                                            : ""
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="scheduleMode"
                                        value="SCHEDULED"
                                        checked={scheduleMode === "SCHEDULED"}
                                        onChange={() => setScheduleMode("SCHEDULED")}
                                    />
                                    Schedule for a future time
                                </label>
                            </nav>

                            {scheduleMode === "SCHEDULED" && (
                                <Input
                                    label="Scheduled Date & Time"
                                    type="datetime-local"
                                    required
                                    value={scheduledAtLocal}
                                    error={fieldErrors.scheduledAt}
                                    hint="Scheduled deliveries cannot be processed before this timestamp."
                                    onChange={(e) => {
                                        setScheduledAtLocal(e.target.value);
                                        setFieldErrors((prev) => ({
                                            ...prev,
                                            scheduledAt: undefined
                                        }));
                                    }}
                                />
                            )}
                        </section>

                        <Input
                            label="Idempotency Key (Optional)"
                            placeholder="e.g., campaign-q4-lead-001"
                            maxLength={128}
                            value={idempotencyKey}
                            error={fieldErrors.idempotencyKey}
                            hint="Optional unique key to prevent accidental duplicate queueing."
                            onChange={(e) => {
                                setIdempotencyKey(e.target.value);
                                setFieldErrors((prev) => ({
                                    ...prev,
                                    idempotencyKey: undefined
                                }));
                            }}
                        />

                        <footer className={styles.formFooter}>
                            <Link href={ROUTES.DELIVERIES} className={styles.inlineLink}>
                                Cancel
                            </Link>
                            <Button
                                type="submit"
                                variant="primary"
                                icon={<Eye size={16} />}
                                disabled={
                                    queueMutation.pending ||
                                    !selectedCampaign ||
                                    (isEmailCampaign &&
                                        (recipientsLoading || recipients.length === 0))
                                }
                            >
                                Preview &amp; Confirm
                            </Button>
                        </footer>
                    </form>
                </Card>
            )}

            <Modal
                open={previewOpen && Boolean(selectedCampaign)}
                title={
                    isFacebookCampaign
                        ? "Preview & Confirm Facebook Publishing"
                        : "Preview & Confirm Email Delivery"
                }
                description="Review the authorized target, schedule, and message content before queueing."
                size="lg"
                closeDisabled={queueMutation.pending}
                onClose={() => setPreviewOpen(false)}
                footer={
                    <nav
                        className={styles.rowActions}
                        aria-label="Preview confirmation actions"
                    >
                        <Button
                            variant="secondary"
                            disabled={queueMutation.pending}
                            onClick={() => setPreviewOpen(false)}
                        >
                            Back to Edit
                        </Button>
                        <Button
                            variant="primary"
                            icon={<Send size={16} />}
                            loading={queueMutation.pending}
                            disabled={queueMutation.pending}
                            onClick={handleConfirmQueue}
                        >
                            {isFacebookCampaign
                                ? "Confirm & Queue Post"
                                : "Confirm & Queue Delivery"}
                        </Button>
                    </nav>
                }
            >
                {selectedCampaign && (
                    <section className={styles.previewSection}>
                        <dl className={styles.metaList}>
                            <article className={styles.metaItem}>
                                <dt className={styles.metaLabel}>Campaign</dt>
                                <dd className={styles.metaValue}>
                                    {selectedCampaign.title}
                                </dd>
                            </article>

                            <article className={styles.metaItem}>
                                <dt className={styles.metaLabel}>Channel</dt>
                                <dd className={styles.metaValue}>
                                    {selectedCampaign.channel}
                                </dd>
                            </article>

                            <article className={styles.metaItem}>
                                <dt className={styles.metaLabel}>
                                    {isFacebookCampaign
                                        ? "Publishing Target"
                                        : "Recipient"}
                                </dt>
                                <dd className={styles.metaValue}>
                                    {isFacebookCampaign
                                        ? "Configured Facebook Page"
                                        : selectedRecipient?.label ??
                                          "Authorized campaign lead"}
                                </dd>
                            </article>

                            <article className={styles.metaItem}>
                                <dt className={styles.metaLabel}>Schedule</dt>
                                <dd className={styles.metaValue}>
                                    {scheduleMode === "SCHEDULED" && scheduledAtLocal
                                        ? formatDateTime(scheduledAtLocal)
                                        : "Immediate processing"}
                                </dd>
                            </article>
                        </dl>

                        {isEmailCampaign && (
                            <article className={styles.metaItem}>
                                <span className={styles.metaLabel}>Subject</span>
                                <p className={styles.metaValue}>
                                    {subject.trim() || "(Default subject)"}
                                </p>
                            </article>
                        )}

                        <article className={styles.metaItem}>
                            <span className={styles.metaLabel}>Message Preview</span>
                            <p className={styles.contentBox}>{body.trim()}</p>
                        </article>
                    </section>
                )}
            </Modal>
        </section>
    );
}

export default function CreateDeliveryPage() {
    return (
        <Suspense fallback={<LoadingState message="Loading delivery form..." />}>
            <CreateDeliveryForm />
        </Suspense>
    );
}