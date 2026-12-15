import Lead from "./models/Lead.js";

const toPlainObject = record => record?.toObject
    ? record.toObject()
    : record;

export default {
    async create(record, { session } = {}) {
        const created = await record.save({ session });
        return toPlainObject(created);
    },

    async findById(id, advisorId = undefined, { session, activeOnly = false } = {}) {
        const filter = { _id: id };
        if (advisorId !== undefined) filter.advisorId = advisorId;
        if (activeOnly) filter.archivedAt = null;
        return Lead.findOne(filter).session(session ?? null).lean().exec();
    },

    async findByAdvisor(advisorId, filters, { page, limit }) {
        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            Lead.find({ advisorId, ...filters })
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .lean()
                .exec(),
            Lead.countDocuments({ advisorId, ...filters }).exec()
        ]);

        return {
            data,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        };
    },

    async findDuplicateContact(advisorId, email, excludeId = null, { session } = {}) {
        const filter = { advisorId, email };
        if (excludeId) filter._id = { $ne: excludeId };
        return Lead.exists(filter).session(session ?? null).exec();
    },

    async update(id, advisorId, changes, { session } = {}) {
        return Lead.findOneAndUpdate(
            { _id: id, advisorId, archivedAt: null },
            { $set: changes },
            {
                returnDocument: "after",
                runValidators: true,
                context: "query",
                session
            }
        ).lean().exec();
    },

    async findEligibleForMarketing(advisorId, filters = {}) {
        return Lead.find({
            ...filters,
            advisorId,
            archivedAt: null,
            marketingConsent: true,
            unsubscribedAt: null
        }).select("_id advisorId name email interest status marketingConsent consentRecordedAt unsubscribedAt source").lean().exec();
    }
};
