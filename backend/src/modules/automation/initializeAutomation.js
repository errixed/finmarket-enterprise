import AutomationRule from "./models/AutomationRule.js";
import ActivityEvent from "./models/ActivityEvent.js";
import AutomationExecution from "./models/AutomationExecution.js";
import OutboxEvent from "./models/OutboxEvent.js";
import createAutomationWorker from "./automationWorker.js";
import {
    readOutboxConfig,
    startOutboxWorker,
    stopOutboxWorker
} from "./outbox/index.js";

let worker = null;
let shutdownPromise = null;

export default async function initializeAutomation({
    startWorker =
        process.env.AUTOMATION_WORKER_ENABLED !== "false"
} = {}) {
    if (shutdownPromise) {
        throw new Error(
            "Automation workers are shutting down."
        );
    }

    await Promise.all([
        AutomationRule.init(),
        ActivityEvent.init(),
        AutomationExecution.init(),
        OutboxEvent.init()
    ]);

    console.log(
        "Automation collections initialized."
    );

    if (startWorker && !worker) {
        const intervalMs = Number(
            process.env.AUTOMATION_WORKER_INTERVAL_MS
        );

        worker = createAutomationWorker(
            Number.isInteger(intervalMs) &&
            intervalMs >= 1000
                ? { intervalMs }
                : {}
        );

        worker.start();

        console.log("Automation worker started.");
    }

    const outboxConfig = readOutboxConfig();

    if (startWorker && outboxConfig.enabled) {
        startOutboxWorker({
            config: outboxConfig
        });

        console.log("Outbox worker started.");
    }

    return worker;
}

export function stopAutomationWorker() {
    if (shutdownPromise) {
        return shutdownPromise;
    }

    const currentWorker = worker;

    shutdownPromise = Promise.all([
        currentWorker?.stop(),
        stopOutboxWorker()
    ]).finally(() => {
        if (worker === currentWorker) {
            worker = null;
        }

        shutdownPromise = null;
    });

    return shutdownPromise;
}