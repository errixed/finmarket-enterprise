import type {
    Relationship
} from "../types/identity";

export function getAdvisorName(
    relationship: Relationship
): string {
    const advisor = relationship.advisorId;

    if (!advisor) {
        return "Unavailable advisor";
    }

    if (typeof advisor === "string") {
        return advisor;
    }

    const user = advisor.userId;

    if (!user) {
        return "Unavailable advisor";
    }

    return typeof user === "string"
        ? user
        : user.name;
}

export function getSpecialistName(
    relationship: Relationship
): string {
    const specialist =
        relationship.specialistUserId;

    if (!specialist) {
        return "Unavailable specialist";
    }

    return typeof specialist === "string"
        ? specialist
        : specialist.name;
}

export function getSpecialistEmail(
    relationship: Relationship
): string {
    const specialist =
        relationship.specialistUserId;

    if (
        !specialist ||
        typeof specialist === "string"
    ) {
        return "";
    }

    return specialist.email ?? "";
}