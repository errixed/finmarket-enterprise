import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createAutomationWorker
} from "../../src/modules/automation/automationWorker.js";

import {
    createOutboxWorker
} from "../../src/modules/automation/outbox/outboxWorker.js";

import {
    OUTBOX_DEFAULTS,
    sanitizeError
} from "../../src/modules/automation/outbox/outboxConfig.js";

const logger = {
    error() {},
    warn() {}
};

function deferred() {
    let resolve;
    let reject;

    const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
    });

    return {
        promise,
        resolve,
        reject
    };
}

function nextTurn() {
    return new Promise(resolve => {
        setImmediate(resolve);
    });
}

test(
    "Automation shutdown waits for an active processing pass",
    async () => {
        const gate = deferred();
        const entered = deferred();

        const worker = createAutomationWorker({
            executionService: {
                async processDue() {
                    entered.resolve();

                    await gate.promise;

                    return {
                        claimed: 1
                    };
                }
            },
            logger
        });

        const processing = worker.tick();

        await entered.promise;

        let completed = false;

        const shutdown = worker.stop().then(() => {
            completed = true;
        });

        await nextTurn();

        assert.equal(completed, false);
        assert.equal(worker.isRunning, false);
        assert.equal(await worker.tick(), null);

        gate.resolve();

        await processing;
        await shutdown;

        assert.equal(completed, true);
    }
);

test(
    "Automation execution service receives a shutdown signal",
    async () => {
        const gate = deferred();
        const entered = deferred();

        let shouldStop;

        const worker = createAutomationWorker({
            executionService: {
                async processDue(options) {
                    shouldStop = options.shouldStop;

                    entered.resolve();

                    await gate.promise;

                    return {};
                }
            },
            logger
        });

        const processing = worker.tick();

        await entered.promise;

        assert.equal(shouldStop(), false);

        const shutdown = worker.stop();

        assert.equal(shouldStop(), true);

        gate.resolve();

        await processing;
        await shutdown;
    }
);

test(
    "Stopped Automation worker can be started again",
    async () => {
        const worker = createAutomationWorker({
            executionService: {
                async processDue() {
                    return {
                        claimed: 1
                    };
                }
            },
            logger
        });

        worker.start();

        await worker.stop();

        assert.equal(await worker.tick(), null);

        worker.start();

        assert.equal(worker.isRunning, true);

        assert.deepEqual(
            await worker.tick(),
            {
                claimed: 1
            }
        );

        await worker.stop();
    }
);

test(
    "Outbox shutdown drains the current event without claiming another",
    async () => {
        const gate = deferred();
        const entered = deferred();

        let claims = 0;
        let completedEvents = 0;
        let shutdownCompleted = false;

        const repository = {
            async failExhaustedEvents() {
                return 0;
            },

            async claimNext() {
                claims += 1;

                return {
                    _id: String(claims),
                    eventId: `event-${claims}`,
                    attempts: 1,
                    payload: {
                        eventId: `event-${claims}`
                    }
                };
            },

            async markDispatched() {
                completedEvents += 1;

                return {
                    status: "DISPATCHED"
                };
            }
        };

        const worker = createOutboxWorker({
            repository,
            dispatch: async () => {
                entered.resolve();

                await gate.promise;
            },
            config: OUTBOX_DEFAULTS,
            logger
        });

        const processing = worker.tick();

        await entered.promise;

        const shutdown = worker.stop().then(() => {
            shutdownCompleted = true;
        });

        await nextTurn();

        assert.equal(shutdownCompleted, false);
        assert.equal(await worker.tick(), null);
        assert.equal(claims, 1);

        gate.resolve();

        const summary = await processing;

        await shutdown;

        assert.equal(shutdownCompleted, true);
        assert.equal(completedEvents, 1);
        assert.equal(claims, 1);
        assert.equal(summary.dispatched, 1);
    }
);

test(
    "Outbox passes never overlap during shutdown",
    async () => {
        const gate = deferred();
        const entered = deferred();

        const worker = createOutboxWorker({
            repository: {
                async claimNext() {
                    return {
                        _id: "record-1",
                        eventId: "event-1",
                        attempts: 1,
                        payload: {}
                    };
                },

                async markDispatched() {
                    return {
                        status: "DISPATCHED"
                    };
                }
            },
            dispatch: async () => {
                entered.resolve();

                await gate.promise;
            },
            config: OUTBOX_DEFAULTS,
            logger
        });

        const first = worker.tick({
            limit: 1
        });

        await entered.promise;

        assert.equal(await worker.tick(), null);

        const stopOne = worker.stop();
        const stopTwo = worker.stop();

        assert.equal(await worker.tick(), null);

        gate.resolve();

        await first;

        await Promise.all([
            stopOne,
            stopTwo
        ]);

        assert.equal(worker.isRunning, false);
    }
);

test(
    "A lost lease is not reported as a successful dispatch",
    async () => {
        const worker = createOutboxWorker({
            repository: {
                async claimNext() {
                    return {
                        _id: "record-1",
                        eventId: "event-1",
                        attempts: 1,
                        payload: {}
                    };
                },

                async markDispatched() {
                    return null;
                }
            },
            dispatch: async () => {},
            config: OUTBOX_DEFAULTS,
            logger
        });

        const summary = await worker.tick({
            limit: 1
        });

        assert.equal(summary.dispatched, 0);
        assert.equal(summary.lostLease, 1);
    }
);

test(
    "Outbox passes enforce configured attempt limits",
    async () => {
        let receivedLimit;
        let exhaustedLimit;

        const worker = createOutboxWorker({
            repository: {
                async failExhaustedEvents({
                    maxAttempts
                }) {
                    exhaustedLimit = maxAttempts;

                    return 0;
                },

                async claimNext({
                    maxAttempts
                }) {
                    receivedLimit = maxAttempts;

                    return null;
                }
            },
            dispatch: async () => {},
            config: {
                ...OUTBOX_DEFAULTS,
                maxAttempts: 4
            },
            logger
        });

        await worker.tick();

        assert.equal(receivedLimit, 4);
        assert.equal(exhaustedLimit, 4);
    }
);

test(
    "Outbox claim identifiers are unique",
    async () => {
        const identifiers = [];

        const worker = createOutboxWorker({
            repository: {
                async claimNext({
                    workerId
                }) {
                    identifiers.push(workerId);

                    return {
                        _id: String(
                            identifiers.length
                        ),
                        eventId: "event-1",
                        attempts: 1,
                        payload: {}
                    };
                },

                async markDispatched() {
                    return {
                        status: "DISPATCHED"
                    };
                }
            },
            dispatch: async () => {},
            config: OUTBOX_DEFAULTS,
            logger
        });

        await worker.tick({
            limit: 2
        });

        assert.equal(
            new Set(identifiers).size,
            2
        );
    }
);

test(
    "Provider credentials are not included in stored errors",
    () => {
        const error = new Error(
            "Provider rejected password=private-password token=private-token"
        );

        const safe = sanitizeError(error);

        assert.ok(
            !safe.message.includes(
                "private-password"
            )
        );

        assert.ok(
            !safe.message.includes(
                "private-token"
            )
        );

        assert.equal(
            safe.code,
            "DISPATCH_FAILED"
        );
    }
);

test(
    "Unsafe error codes are not retained",
    () => {
        const error = new Error(
            "Provider unavailable"
        );

        error.code =
            "private token abc.def.ghi";

        const safe = sanitizeError(error);

        assert.equal(
            safe.code,
            "DISPATCH_FAILED"
        );
    }
);

test(
    "Permanent dispatch failures retain safe error codes",
    () => {
        const error = new Error(
            "Private entity information"
        );

        error.statusCode = 404;
        error.code = "ENTITY_NOT_FOUND";

        const safe = sanitizeError(error);

        assert.equal(
            safe.code,
            "ENTITY_NOT_FOUND"
        );

        assert.equal(
            safe.message,
            "Event dispatch was rejected."
        );
    }
);