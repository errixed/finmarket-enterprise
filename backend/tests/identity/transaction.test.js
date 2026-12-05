import test, {
    before,
    after
} from "node:test";

import assert from "node:assert/strict";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

import {
    runInTransaction
} from "../../src/utils/runInTransaction.js";

import {
    connectTestDatabase,
    disconnectTestDatabase
} from "../helpers/testDatabase.js";

const businessSchema = new mongoose.Schema({
    reference: {
        type: String,
        required: true
    }
});

const eventSchema = new mongoose.Schema({
    eventId: {
        type: String,
        required: true,
        unique: true
    },
    businessReference: {
        type: String,
        required: true
    }
});

const BusinessRecord = mongoose.model(
    "TransactionTestBusiness",
    businessSchema
);

const EventRecord = mongoose.model(
    "TransactionTestEvent",
    eventSchema
);

before(async () => {
    await connectTestDatabase("transactions");

    await BusinessRecord.init();
    await EventRecord.init();

    await BusinessRecord.createCollection();
    await EventRecord.createCollection();
});

after(async () => {
    await disconnectTestDatabase();
});

test(
    "Shared transaction: MongoDB supports transactions",
    async () => {
        const result =
            await mongoose.connection.db.command({
                hello: 1
            });

        assert.ok(
            result.setName ||
            result.msg === "isdbgrid"
        );
    }
);

test(
    "Shared transaction: writes are committed",
    async () => {
        const reference = randomUUID();

        const result = await runInTransaction(
            async session => {
                const [record] =
                    await BusinessRecord.create(
                        [{ reference }],
                        { session }
                    );

                return record;
            }
        );

        assert.ok(result._id);

        const stored =
            await BusinessRecord.findById(
                result._id
            );

        assert.ok(stored);

        assert.equal(
            stored.reference,
            reference
        );
    }
);

test(
    "Shared transaction: business record and event commit together",
    async () => {
        const reference = randomUUID();
        const eventId = randomUUID();

        await runInTransaction(async session => {
            await BusinessRecord.create(
                [{ reference }],
                { session }
            );

            await EventRecord.create(
                [{
                    eventId,
                    businessReference: reference
                }],
                { session }
            );
        });

        const business =
            await BusinessRecord.findOne({
                reference
            });

        const event =
            await EventRecord.findOne({
                eventId
            });

        assert.ok(business);
        assert.ok(event);

        assert.equal(
            event.businessReference,
            business.reference
        );
    }
);

test(
    "Shared transaction: failed operations roll back all writes",
    async () => {
        const reference = randomUUID();
        const eventId = randomUUID();

        await assert.rejects(
            () => runInTransaction(
                async session => {
                    await BusinessRecord.create(
                        [{ reference }],
                        { session }
                    );

                    await EventRecord.create(
                        [{
                            eventId,
                            businessReference: reference
                        }],
                        { session }
                    );

                    throw new Error(
                        "Intentional transaction failure."
                    );
                }
            ),
            /Intentional transaction failure/
        );

        const business =
            await BusinessRecord.findOne({
                reference
            });

        const event =
            await EventRecord.findOne({
                eventId
            });

        assert.equal(business, null);
        assert.equal(event, null);
    }
);

test(
    "Shared transaction: failed event write rolls back business change",
    async () => {
        const reference = randomUUID();
        const eventId = randomUUID();

        await EventRecord.create({
            eventId,
            businessReference: "existing-record"
        });

        await assert.rejects(
            () => runInTransaction(
                async session => {
                    await BusinessRecord.create(
                        [{ reference }],
                        { session }
                    );

                    await EventRecord.create(
                        [{
                            eventId,
                            businessReference: reference
                        }],
                        { session }
                    );
                }
            ),
            error => error.code === 11000
        );

        const business =
            await BusinessRecord.findOne({
                reference
            });

        assert.equal(business, null);

        const existingEvent =
            await EventRecord.findOne({
                eventId
            });

        assert.ok(existingEvent);

        assert.equal(
            existingEvent.businessReference,
            "existing-record"
        );
    }
);

test(
    "Shared transaction: uncommitted records are not externally visible",
    async () => {
        const reference = randomUUID();

        await runInTransaction(async session => {
            await BusinessRecord.create(
                [{ reference }],
                { session }
            );

            const internalRecord =
                await BusinessRecord.findOne({
                    reference
                }).session(session);

            const externalRecord =
                await BusinessRecord.findOne({
                    reference
                }).session(null);

            assert.ok(internalRecord);
            assert.equal(externalRecord, null);
        });

        const committedRecord =
            await BusinessRecord.findOne({
                reference
            });

        assert.ok(committedRecord);
    }
);

test(
    "Shared transaction: callback result is returned",
    async () => {
        const result =
            await runInTransaction(
                async () => {
                    return {
                        success: true
                    };
                }
            );

        assert.deepEqual(result, {
            success: true
        });
    }
);

test(
    "Shared transaction: invalid operation is rejected",
    async () => {
        await assert.rejects(
            () => runInTransaction(null),
            /Transaction operation must be a function/
        );
    }
);