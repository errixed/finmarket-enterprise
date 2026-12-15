import mongoose from "mongoose";
import app from "./app.js";
import config, {
    validateConfiguration
} from "./config.js";
import connectDatabase from "./config/database.js";
import initializeIdentityModels from "./config/initialize-identity-models.js";
import initializeAutomation, {
    stopAutomationWorker
} from "./modules/automation/initializeAutomation.js";
import {
    createCampaignScheduler
} from "./modules/campaigns/campaignScheduler.js";
import {
    startDeliveryWorker,
    stopDeliveryWorker
} from "./modules/delivery/services/deliveryWorker.js";
import logError from "./utils/logError.js";

let server;
let shuttingDown = false;
let campaignScheduler = null;

function readEnabled(value, fallback = true) {
    if (value === undefined) {
        return fallback;
    }

    return String(value).trim().toLowerCase() !== "false";
}

function readInterval(value, fallback, minimum = 1000) {
    const parsed = Number(value);

    return Number.isSafeInteger(parsed) &&
        parsed >= minimum
        ? parsed
        : fallback;
}

function startCampaignWorker() {
    if (
        !readEnabled(
            process.env.CAMPAIGN_SCHEDULER_ENABLED
        )
    ) {
        console.log("Campaign scheduler disabled.");
        return;
    }

    if (campaignScheduler) return;

    campaignScheduler = createCampaignScheduler({
        intervalMs: readInterval(
            process.env.CAMPAIGN_SCHEDULER_INTERVAL_MS,
            5000
        )
    });

    campaignScheduler.start();

    console.log("Campaign scheduler started.");
}

async function stopCampaignWorker() {
    if (!campaignScheduler) return;

    const current = campaignScheduler;

    await current.stop();

    if (campaignScheduler === current) {
        campaignScheduler = null;
    }
}

function startDeliveryProcessingWorker() {
    const worker = startDeliveryWorker({
        enabled: readEnabled(
            process.env.DELIVERY_WORKER_ENABLED
        ),
        intervalMs: readInterval(
            process.env.DELIVERY_WORKER_INTERVAL_MS,
            30000
        ),
        limit: readInterval(
            process.env.DELIVERY_WORKER_BATCH_SIZE,
            20,
            1
        )
    });

    console.log(
        worker
            ? "Delivery worker started."
            : "Delivery worker disabled."
    );
}

function closeHttpServer() {
    if (!server) {
        return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
        server.close(error => {
            if (error) {
                reject(error);
            } else {
                resolve();
            }
        });

        server.closeIdleConnections?.();
    });
}

function getShutdownTimeout() {
    return readInterval(
        process.env.SHUTDOWN_TIMEOUT_MS,
        60000
    );
}

async function drainApplication() {
    const results = await Promise.allSettled([
        closeHttpServer(),
        stopCampaignWorker(),
        stopDeliveryWorker(),
        stopAutomationWorker()
    ]);

    const failures = results.filter(
        result => result.status === "rejected"
    );

    if (failures.length > 0) {
        throw new AggregateError(
            failures.map(result => result.reason),
            "One or more application components failed to drain."
        );
    }
}

async function shutdown(signal) {
    if (shuttingDown) return;

    shuttingDown = true;

    console.log(
        `${signal} received. Shutting down...`
    );

    const forceExit = setTimeout(() => {
        console.error("Shutdown timeout.");
        process.exit(1);
    }, getShutdownTimeout());

    forceExit.unref();

    try {
        await drainApplication();

        console.log(
            "HTTP requests and background workers drained."
        );

        await mongoose.disconnect();

        console.log("MongoDB connection closed.");

        clearTimeout(forceExit);

        process.exit(0);
    } catch (error) {
        logError("Shutdown failed:", error);

        clearTimeout(forceExit);

        process.exit(1);
    }
}

try {
    validateConfiguration();

    await connectDatabase(config.MONGO_URI);

    await initializeIdentityModels();

    await initializeAutomation();

    startCampaignWorker();

    startDeliveryProcessingWorker();

    server = app.listen(config.PORT, () => {
        console.log(
            `FinMarket-Enterprise backend running on port ${config.PORT}`
        );
    });

    process.once("SIGTERM", () => {
        void shutdown("SIGTERM");
    });

    process.once("SIGINT", () => {
        void shutdown("SIGINT");
    });
} catch (error) {
    logError("Backend startup failed:", error);

    try {
        await drainApplication();

        await mongoose.disconnect();
    } catch (cleanupError) {
        logError(
            "Backend startup cleanup failed:",
            cleanupError
        );
    }

    process.exit(1);
}