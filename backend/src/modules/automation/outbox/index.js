import createAutomationService from "../automationService.js";
import {
    createOutboxWorker
} from "./outboxWorker.js";
import {
    readOutboxConfig
} from "./outboxConfig.js";

export {
    enqueueEvent,
    createOutboxService
} from "./outboxService.js";

export {
    createOutboxWorker
} from "./outboxWorker.js";

export {
    readOutboxConfig
} from "./outboxConfig.js";

let worker = null;
let shutdownPromise = null;

export function startOutboxWorker({
    config = readOutboxConfig(),
    dispatch = createAutomationService().publishEvent
} = {}) {
    if (shutdownPromise) {
        throw new Error(
            "The Outbox worker is shutting down."
        );
    }

    if (worker) return worker;

    worker = createOutboxWorker({
        config,
        dispatch
    });

    worker.start();

    return worker;
}

export function stopOutboxWorker() {
    if (shutdownPromise) {
        return shutdownPromise;
    }

    if (!worker) {
        return Promise.resolve();
    }

    const currentWorker = worker;

    shutdownPromise = currentWorker.stop().finally(() => {
        if (worker === currentWorker) {
            worker = null;
        }

        shutdownPromise = null;
    });

    return shutdownPromise;
}