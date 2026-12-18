import { describe, expect, it } from "vitest";
import { validateCsvRows, validateCsvValue } from "../src/components/csv-import.tsx";

// Audit2 23 (Back office) #1: date validation took days the calendar doesn't have
// (Date.parse rolls 2026-02-30 over to March 2).

const column = { id: "d", label: "D", type: "date" as const };

describe("validateCsvValue dates", () => {
  it("refuses impossible days", () => {
    for (const v of ["2026-02-30", "2026-04-31", "2025-02-29", "2026-13-01", "2026-00-10"]) expect(validateCsvValue(column, v)).toBeTruthy();
  });

  it("accepts real days, leap days and date-times", () => {
    for (const v of ["2024-02-29", "2026-12-31", "2026-01-01", "2026-12-01T10:30"]) expect(validateCsvValue(column, v)).toBeUndefined();
  });

  it("validateCsvRows flags the row", () => {
    const [row] = validateCsvRows([{ D: "2026-02-30" }], { d: "D" }, [column]);
    expect(row?.values.d).toBe("2026-02-30");
    expect(row?.errors.d).toBeTruthy();
  });
});
