import { randomUUID } from "node:crypto";
import automationRepository from "./automationRepository.js";
import { createDefaultAdapters } from "./automationAdapters.js";
import createExecutionService from "./automationExecutionService.js";

export function createAutomationWorker({
    executionService = createExecutionService({
        repository: automationRepository,
        adapters: createDefaultAdapters(),
        workerId: `worker_${randomUUID().slice(0, 8)}`
    }),
    intervalMs = 30_000,
    batchSize = 25,
    logger = console
} = {}) {
    let timer = null;
    let activePass = null;
    let stopped = true;
    let stopping = false;
    let stopRequested = false;

    async function tick() {
        if (activePass || stopping || stopRequested) return null;

        activePass = Promise.resolve().then(async () => {
            try {
                return await executionService.processDue({
                    limit: batchSize,
                    shouldStop: () => stopRequested
                });
            } catch {
                logger.error("Automation worker pass failed.");
                return null;
            }
        });

        try {
            return await activePass;
        } finally {
            activePass = null;
        }
    }

    function schedule() {
        if (stopped || stopping) return;

        timer = setTimeout(async () => {
            timer = null;

            await tick();

            schedule();
        }, intervalMs);

        timer.unref?.();
    }

    return {
        tick,

        start() {
            if (!stopped || stopping) return;

            stopped = false;
            stopRequested = false;

            schedule();
        },

        async stop() {
            stopped = true;
            stopping = true;
            stopRequested = true;

            clearTimeout(timer);
            timer = null;

            try {
                if (activePass) {
                    await activePass;
                }
            } finally {
                stopping = false;
            }
        },

        get isRunning() {
            return !stopped;
        }
    };
}

export default createAutomationWorker;