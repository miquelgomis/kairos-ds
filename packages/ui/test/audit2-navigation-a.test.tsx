import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getPaginationRange } from "../src/components/pagination.tsx";

// Audit 06 (Navigation) · 0.4.18: impossible page totals and physical RTL classes.
describe("getPaginationRange with impossible totals (MEDIA 1)", () => {
  it("shows no pages for a total that is not a finite count", () => {
    expect(getPaginationRange(1, NaN)).toEqual([]);
    expect(getPaginationRange(1, Infinity)).toEqual([]);
    expect(getPaginationRange(1, -3)).toEqual([]);
  });

  it("falls back to the default siblings when siblings is not a count", () => {
    expect(getPaginationRange(2, 20, NaN)).toEqual(getPaginationRange(2, 20));
    expect(getPaginationRange(2, 20, NaN)).toContain(2);
  });

  it("keeps valid input as before", () => {
    expect(getPaginationRange(4, 20)).toEqual([1, 2, 3, 4, 5, "end-ellipsis", 20]);
    expect(getPaginationRange(1, 3)).toEqual([1, 2, 3]);
  });
});

describe("Navigation classes mirror in RTL (MEDIA 2)", () => {
  const read = (file: string) => readFileSync(join(import.meta.dirname, "../src/components", file), "utf8");
  it("SiteHeaderBrand pushes the nav with an inline-end margin", () => {
    expect(read("site-header.tsx")).not.toMatch(/\bmr-auto\b/);
  });
  it("a nested MobileNavLink indents from the inline start", () => {
    expect(read("mobile-nav.tsx")).not.toMatch(/\bpl-4\b/);
  });
  it("StepperTrigger aligns text to the start", () => {
    expect(read("stepper.tsx")).not.toMatch(/\btext-left\b/);
  });
});
