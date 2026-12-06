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
import logError from "./utils/logError.js";

let server;
let shuttingDown = false;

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
    const value = Number(
        process.env.SHUTDOWN_TIMEOUT_MS
    );

    return Number.isSafeInteger(value) &&
        value >= 1000
        ? value
        : 60000;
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
        await Promise.all([
            closeHttpServer(),
            stopAutomationWorker()
        ]);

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
        await stopAutomationWorker();

        await mongoose.disconnect();
    } catch (cleanupError) {
        logError(
            "Backend startup cleanup failed:",
            cleanupError
        );
    }

    process.exit(1);
}