export type Identifiable = {
    id?: string;
    _id?: string;
};

export function getResourceId(
    resource: Identifiable
): string {
    const id = resource.id ?? resource._id;

    if (
        typeof id !== "string" ||
        id.trim().length === 0
    ) {
        throw new Error(
            "Resource identifier is missing."
        );
    }

    return id;
}

export function isObjectId(
    value: unknown
): value is string {
    return typeof value === "string" &&
        /^[a-f0-9]{24}$/i.test(value);
}

export function encodeResourceId(
    id: string
): string {
    if (!isObjectId(id)) {
        throw new Error(
            "Invalid resource identifier."
        );
    }

    return encodeURIComponent(id);
}