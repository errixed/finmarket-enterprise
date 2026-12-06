import type { StatusVariant } from "@/components/ui";

// Shapes returned by /api/v1/automations and /api/v1/analytics/summary.
// They mirror the backend responses exactly (records use _id).

export const TRIGGERS = [
    "LEAD_CREATED",
    "LEAD_STATUS_CHANGED",
    "CONSULTATION_REQUESTED",
    "CAMPAIGN_CREATED",
    "CAMPAIGN_ACTIVATED",
    "CAMPAIGN_COMPLETED",
    "DELIVERY_QUEUED",
    "DELIVERY_SENT",
    "DELIVERY_FAILED"
] as const;

export const ACTIONS = [
    "CREATE_NOTIFICATION",
    "SEND_EMAIL",
    "SCHEDULE_FOLLOW_UP"
] as const;

export const EVENT_TYPES = [
    ...TRIGGERS,
    "AUTOMATION_EXECUTED",
    "AUTOMATION_FAILED"
] as const;

export const ENTITY_TYPES = ["LEAD", "CAMPAIGN", "DELIVERY_JOB", "AUTOMATION_RULE"] as const;
export const EVENT_SOURCES = ["INTERNAL", "SIMULATION"] as const;
export const PROCESSING_STATUSES = ["RECEIVED", "PROCESSING", "PROCESSED", "FAILED"] as const;
export const EXECUTION_STATUSES = [
    "PENDING",
    "PROCESSING",
    "COMPLETED",
    "FAILED",
    "UNCERTAIN",
    "SKIPPED",
    "SIMULATED"
] as const;

export type Trigger = typeof TRIGGERS[number];
export type Action = typeof ACTIONS[number];
export type EventType = typeof EVENT_TYPES[number];
export type EntityType = typeof ENTITY_TYPES[number];
export type EventSource = typeof EVENT_SOURCES[number];
export type ProcessingStatus = typeof PROCESSING_STATUSES[number];
export type ExecutionStatus = typeof EXECUTION_STATUSES[number];

export const DELAY_MINUTES_MAX = 43200;

// Loop guard (backend automationConstants.js): email actions only react to
// lead triggers; campaign and delivery triggers can only notify.
const LEAD_TRIGGERS: readonly Trigger[] = [
    "LEAD_CREATED",
    "LEAD_STATUS_CHANGED",
    "CONSULTATION_REQUESTED"
];

export function isActionAllowed(trigger: Trigger, action: Action): boolean {
    return action === "CREATE_NOTIFICATION" || LEAD_TRIGGERS.includes(trigger);
}

export function isEmailAction(action: Action): boolean {
    return action === "SEND_EMAIL" || action === "SCHEDULE_FOLLOW_UP";
}

export type ActionConfig = {
    subject: string;
    body: string;
};

export type AutomationRule = {
    _id: string;
    ownerId: string;
    name: string;
    description: string;
    trigger: Trigger;
    action: Action;
    campaignId: string | null;
    delayMinutes: number;
    enabled: boolean;
    actionConfig: ActionConfig;
    allowSpecialistToggle: boolean;
    executionCount: number;
    lastExecutedAt: string | null;
    createdAt: string;
    updatedAt: string;
};

export type RuleInput = {
    name: string;
    description: string;
    trigger: Trigger;
    action: Action;
    campaignId: string | null;
    delayMinutes: number;
    enabled: boolean;
    actionConfig: ActionConfig;
    allowSpecialistToggle: boolean;
};

export type ActivityEvent = {
    _id: string;
    eventId: string;
    eventType: EventType;
    entityType: EntityType;
    entityId: string;
    ownerId: string;
    campaignId: string | null;
    occurredAt: string;
    metadata: Record<string, unknown>;
    source: EventSource;
    processingStatus: ProcessingStatus;
    processingError?: string | null;
    matchedRuleCount: number;
    createdAt: string;
};

export type AutomationExecution = {
    _id: string;
    eventId: string;
    automationRuleId: string;
    ownerId: string;
    campaignId: string | null;
    trigger: Trigger;
    action: Action;
    entityType: EntityType;
    entityId: string;
    simulated: boolean;
    status: ExecutionStatus;
    scheduledFor: string;
    attemptCount: number;
    lastAttemptAt: string | null;
    completedAt: string | null;
    result: Record<string, unknown> | null;
    error: string | Record<string, unknown> | null;
    createdAt: string;
};

export type SimulationInput = {
    eventType: Trigger;
    entityType?: EntityType;
    entityId?: string;
    eventId?: string;
};

export type SimulatedAction = {
    ruleId: string;
    ruleName: string | null;
    action: Action;
    delayMinutes: number | null;
    scheduledFor: string;
    status: ExecutionStatus;
};

export type SimulationResult = {
    event: ActivityEvent;
    simulatedActions: SimulatedAction[];
};

export type CountMap = Record<string, number>;

export type AnalyticsSummary = {
    scope: {
        role: string;
        level: "PLATFORM" | "OWN_RESOURCES" | "ASSIGNED_CAMPAIGNS";
        campaignCount?: number;
    };
    rules: {
        total: number;
        enabled: number;
        disabled: number;
        byTrigger: CountMap;
        byAction: CountMap;
    };
    events: {
        total: number;
        withMatchingRules: number;
        byType: CountMap;
        byProcessingStatus: CountMap;
    };
    simulatedActions: {
        total: number;
        byAction: CountMap;
    };
    executedActions: {
        total: number;
        byAction: CountMap;
        byStatus: CountMap;
    };
    business: {
        // null for Marketing Specialists: lead data is never shared.
        leads: {
            total: number;
            byStatus: CountMap;
            consultationRequests: number;
            converted: number;
            conversionRate: number;
        } | null;
        campaigns: {
            total: number;
            byStatus: CountMap;
            active: number;
            completed: number;
        };
        deliveries: {
            total: number;
            byStatus: CountMap;
            sent: number;
            failed: number;
        };
    };
    generatedAt: string;
};

// ---------------------------------------------------------------------------
// Display labels. Status is always shown as text as well as colour.
// ---------------------------------------------------------------------------

export function humanize(value: string): string {
    const text = value.toLowerCase().replace(/_/g, " ");

    return text.charAt(0).toUpperCase() + text.slice(1);
}

export const EXECUTION_STATUS_VARIANT: Record<ExecutionStatus, StatusVariant> = {
    PENDING: "info",
    PROCESSING: "info",
    COMPLETED: "success",
    FAILED: "danger",
    UNCERTAIN: "warning",
    SKIPPED: "neutral",
    SIMULATED: "neutral"
};

export const EXECUTION_STATUS_LABEL: Record<ExecutionStatus, string> = {
    PENDING: "Scheduled",
    PROCESSING: "Running",
    COMPLETED: "Completed",
    FAILED: "Failed",
    UNCERTAIN: "Uncertain (not retried)",
    SKIPPED: "Skipped",
    SIMULATED: "Simulated (not sent)"
};

export const PROCESSING_STATUS_VARIANT: Record<ProcessingStatus, StatusVariant> = {
    RECEIVED: "info",
    PROCESSING: "info",
    PROCESSED: "success",
    FAILED: "danger"
};

export function toOptions(values: readonly string[]) {
    return values.map(value => ({ value, label: humanize(value) }));
}
