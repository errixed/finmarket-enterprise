import createAutomationService from "../automationService.js";
import { createOutboxWorker } from "./outboxWorker.js";
import { readOutboxConfig } from "./outboxConfig.js";

// Public outbox interface.
//
// Publishers (M2, M3, M4) import only enqueueEvent:
//   import { enqueueEvent } from "../automation/outbox/index.js";
//
// The server lifecycle (M1) uses startOutboxWorker / stopOutboxWorker,
// which initializeAutomation() already calls.

export { enqueueEvent, createOutboxService } from "./outboxService.js";
export { createOutboxWorker } from "./outboxWorker.js";
export { readOutboxConfig } from "./outboxConfig.js";

let worker = null;

export function startOutboxWorker({
    config = readOutboxConfig(),
    dispatch = createAutomationService().publishEvent
} = {}) {
    if (worker) return worker;

    worker = createOutboxWorker({ config, dispatch });
    worker.start();

    return worker;
}

export function stopOutboxWorker() {
    worker?.stop();
    worker = null;
}
