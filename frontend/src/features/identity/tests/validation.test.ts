import {
    describe,
    it,
    expect
} from "vitest";

import {
    validateName,
    validateEmail,
    validatePassword,
    validateConfirmation,
    splitSpecialties
} from "../utils/validation";

describe("Identity validation", () => {
    it("accepts valid names", () => {
        expect(validateName("James Wilson")).toBe("");
    });

    it("rejects short names", () => {
        expect(validateName("A")).not.toBe("");
    });

    it("rejects long names", () => {
        expect(validateName("A".repeat(101))).not.toBe("");
    });

    it("accepts valid email addresses", () => {
        expect(
            validateEmail("user@example.com")
        ).toBe("");
    });

    it("rejects invalid email addresses", () => {
        expect(
            validateEmail("invalid-email")
        ).not.toBe("");
    });

    it("rejects oversized email addresses", () => {
        expect(
            validateEmail(`${"a".repeat(255)}@example.com`)
        ).not.toBe("");
    });

    it("accepts valid passwords", () => {
        expect(
            validatePassword("Password123!")
        ).toBe("");
    });

    it("rejects short passwords", () => {
        expect(
            validatePassword("short")
        ).not.toBe("");
    });

    it("rejects oversized passwords", () => {
        expect(
            validatePassword("a".repeat(1025))
        ).not.toBe("");
    });

    it("accepts matching passwords", () => {
        expect(
            validateConfirmation("password", "password")
        ).toBe("");
    });

    it("rejects different passwords", () => {
        expect(
            validateConfirmation("password", "different")
        ).not.toBe("");
    });

    it("normalizes and deduplicates specialties", () => {
        expect(
            splitSpecialties(
                "Retirement Planning, , Investment Planning, Retirement Planning"
            )
        ).toEqual([
            "Retirement Planning",
            "Investment Planning"
        ]);
    });
});