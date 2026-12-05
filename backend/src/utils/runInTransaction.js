import mongoose from "mongoose";

export async function runInTransaction(operation) {
    if (typeof operation !== "function") {
        throw new TypeError(
            "Transaction operation must be a function."
        );
    }

    if (mongoose.connection.readyState !== 1) {
        throw new Error(
            "MongoDB connection is not available."
        );
    }

    return mongoose.connection.transaction(
        async session => {
            return operation(session);
        },
        {
            readPreference: "primary",
            readConcern: {
                level: "snapshot"
            },
            writeConcern: {
                w: "majority"
            }
        }
    );
}