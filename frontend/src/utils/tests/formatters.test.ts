import {
    describe,
    it,
    expect
} from "vitest";

import {
    formatDate,
    formatDateTime,
    formatNumber,
    formatCurrency,
    formatPercentage,
    formatLabel,
    getInitials
} from "../formatters";

describe("Shared formatters", () => {
    it("handles missing and invalid dates", () => {
        expect(formatDate(null)).toBe("—");
        expect(formatDate("invalid-date")).toBe("—");
    });

    it("formats valid dates", () => {
        const result = formatDate(
            "2026-12-01T12:00:00Z"
        );

        expect(result).toContain("2026");
        expect(result).toContain("Dec");
    });

    it("formats valid date-time values", () => {
        const result = formatDateTime(
            "2026-12-01T12:00:00Z"
        );

        expect(result).toContain("2026");
        expect(result).not.toBe("—");
    });

    it("formats numeric values", () => {
        expect(
            formatNumber(1234.5)
        ).toBe("1,234.5");
    });

    it("formats currency values", () => {
        expect(
            formatCurrency(1234.5)
        ).toContain("1,234.50");
    });

    it("formats percentage ratios", () => {
        expect(
            formatPercentage(0.25)
        ).toBe("25%");
    });

    it("handles invalid numeric values", () => {
        expect(formatNumber(NaN)).toBe("—");
        expect(formatCurrency(null)).toBe("—");
        expect(formatPercentage(Infinity)).toBe("—");
    });

    it("formats enum labels", () => {
        expect(
            formatLabel("MARKETING_SPECIALIST")
        ).toBe("Marketing Specialist");
    });

    it("generates initials", () => {
        expect(
            getInitials("James Wilson")
        ).toBe("JW");

        expect(
            getInitials("James")
        ).toBe("JA");

        expect(
            getInitials("")
        ).toBe("?");
    });
});