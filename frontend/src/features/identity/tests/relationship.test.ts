import {
    describe,
    it,
    expect
} from "vitest";

import {
    getAdvisorName,
    getSpecialistName,
    getSpecialistEmail
} from "../utils/relationship";

import type {
    Relationship
} from "../types/identity";

const relationship: Relationship = {
    _id: "relationship-id",
    advisorId: {
        _id: "advisor-id",
        userId: {
            _id: "advisor-user-id",
            name: "James Wilson"
        }
    },
    specialistUserId: {
        _id: "specialist-user-id",
        name: "Michael Brown",
        email: "specialist@example.com"
    },
    status: "ACCEPTED",
    createdAt: "",
    updatedAt: ""
};

describe("Relationship formatting", () => {
    it("returns the populated advisor name", () => {
        expect(
            getAdvisorName(relationship)
        ).toBe("James Wilson");
    });

    it("returns the populated specialist name", () => {
        expect(
            getSpecialistName(relationship)
        ).toBe("Michael Brown");
    });

    it("returns the specialist email", () => {
        expect(
            getSpecialistEmail(relationship)
        ).toBe("specialist@example.com");
    });

    it("handles an unpopulated advisor ID", () => {
        expect(
            getAdvisorName({
                ...relationship,
                advisorId: "advisor-id"
            })
        ).toBe("advisor-id");
    });

    it("handles a missing advisor", () => {
        expect(
            getAdvisorName({
                ...relationship,
                advisorId: null
            })
        ).toBe("Unavailable advisor");
    });

    it("handles a missing specialist", () => {
        expect(
            getSpecialistName({
                ...relationship,
                specialistUserId: null
            })
        ).toBe("Unavailable specialist");
    });

    it("handles an unavailable specialist email", () => {
        expect(
            getSpecialistEmail({
                ...relationship,
                specialistUserId: "specialist-id"
            })
        ).toBe("");
    });
});