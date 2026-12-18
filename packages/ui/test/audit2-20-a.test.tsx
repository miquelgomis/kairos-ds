import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BlogCardDate, BlogCardReadingTime } from "../src/components/blog-card.tsx";
import { PricingPlan, PricingPrice, PricingTable } from "../src/components/pricing-table.tsx";

// Audit2 20 (Marketing) #1: an invalid locale tag threw a RangeError in
// BlogCardDate and PricingTable; NaN/Infinity minutes and negative prices were printed.

describe("marketing figures and locales", () => {
  it("BlogCardDate falls back for a tag Intl can't read", () => {
    const { container } = render(<BlogCardDate date="2026-12-01" locale="xx-INVALID-!" />);
    expect(container.querySelector("time")?.textContent).toMatch(/2026/);
  });

  it("BlogCardReadingTime states no reading time for NaN or Infinity", () => {
    const { container } = render(
      <>
        <BlogCardReadingTime minutes={Number.NaN} />
        <BlogCardReadingTime minutes={Number.POSITIVE_INFINITY} />
        <BlogCardReadingTime minutes={4} />
      </>,
    );
    expect(container.textContent).toBe("4 min read");
  });

  it("PricingTable survives an invalid locale and never prints a negative price", () => {
    const { container } = render(
      <PricingTable currency="EUR" locale="xx-INVALID-!">
        <PricingPlan>
          <PricingPrice monthly={20} />
        </PricingPlan>
        <PricingPlan>
          <PricingPrice monthly={-20} />
        </PricingPlan>
      </PricingTable>,
    );
    const text = container.textContent ?? "";
    expect(text).toMatch(/20/);
    expect(text).not.toMatch(/-20|−20/);
    expect(text).toContain("—");
  });
});
