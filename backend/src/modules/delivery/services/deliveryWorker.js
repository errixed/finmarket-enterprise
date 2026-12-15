import * as deliveryRepo from "../repositories/deliveryRepository.js";
import { processDeliveryInternal } from "./deliveryService.js";

let workerTimer = null;
let activeBatchPromise = null;
let stopping = false;
let shutdownPromise = null;

export const processDueDeliveries = async (options = {}) => {
    if (stopping && !options.allowWhileStopping) {
        return {
            checked: 0,
            processed: 0,
            failed: 0,
            skipped: 0,
            results: [],
            alreadyRunning: false,
            stopping: true
        };
    }

    if (activeBatchPromise) {
        return {
            checked: 0,
            processed: 0,
            failed: 0,
            skipped: 0,
            results: [],
            alreadyRunning: true
        };
    }

    const runBatch = async () => {
        const now = options.now ? new Date(options.now) : new Date();
        const limit = options.limit ?? 20;
        const dueJobs = await deliveryRepo.findDueScheduledDeliveries(now, limit);

        let processed = 0;
        let failed = 0;
        let skipped = 0;
        const results = [];

        for (const job of dueJobs) {
            if (stopping) {
                break;
            }

            try {
                const updated = await processDeliveryInternal(job._id, {
                    ...options,
                    now
                });

                if (updated?.deliveryStatus === "SENT") {
                    processed += 1;
                } else {
                    failed += 1;
                }

                results.push({
                    jobId: job._id,
                    status: updated?.deliveryStatus ?? "UNKNOWN"
                });
            } catch (error) {
                skipped += 1;
                results.push({
                    jobId: job._id,
                    status: "SKIPPED",
                    code: error?.code ?? "PROCESSING_SKIPPED"
                });
            }
        }

        return {
            checked: dueJobs.length,
            processed,
            failed,
            skipped,
            results,
            alreadyRunning: false
        };
    };

    activeBatchPromise = runBatch();

    try {
        return await activeBatchPromise;
    } finally {
        activeBatchPromise = null;
    }
};

export const startDeliveryWorker = (options = {}) => {
    if (shutdownPromise) {
        throw new Error("The Delivery worker is shutting down.");
    }

    if (workerTimer) {
        return workerTimer;
    }

    const enabled =
        options.enabled ??
        String(process.env.DELIVERY_WORKER_ENABLED ?? "true")
            .trim()
            .toLowerCase() !== "false";

    if (!enabled) {
        return null;
    }

    stopping = false;

    const intervalMs = Number.parseInt(
        options.intervalMs ?? process.env.DELIVERY_WORKER_INTERVAL_MS ?? 30_000,
        10
    );

    const safeInterval =
        Number.isFinite(intervalMs) && intervalMs >= 1_000
            ? intervalMs
            : 30_000;

    workerTimer = setInterval(() => {
        if (stopping) return;
        processDueDeliveries(options).catch(() => {
            // Keep polling loop resilient to transient DB/provider issues.
        });
    }, safeInterval);

    workerTimer.unref?.();

    return workerTimer;
};

export const stopDeliveryWorker = async () => {
    if (shutdownPromise) {
        return shutdownPromise;
    }

    stopping = true;

    if (workerTimer) {
        clearInterval(workerTimer);
        workerTimer = null;
    }

    const inFlight = activeBatchPromise;

    shutdownPromise = Promise.resolve(inFlight)
        .catch(() => {
            // In-flight errors are isolated during graceful drain.
        })
        .finally(() => {
            stopping = false;
            shutdownPromise = null;
        });

    return shutdownPromise;
};

export const isDeliveryWorkerRunning = () => Boolean(workerTimer);