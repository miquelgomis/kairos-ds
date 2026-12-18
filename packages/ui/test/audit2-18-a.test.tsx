import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ComplianceFacts } from "../src/components/compliance-facts.tsx";
import { DirectoryListingCard, sentenceExcerpt } from "../src/components/directory-listing-card.tsx";
import { VerificationCriteria } from "../src/components/verification-badge.tsx";

// Audit2 18 (Directory) #1–#3: impossible ranks printed as positions, an invalid
// locale tag throwing in sentenceExcerpt, a null country and an Invalid Date
// checkedAt taking the whole card down.

describe("DirectoryListingCard rank", () => {
  it("shows only whole positions from 1", () => {
    for (const rank of [-3, 0, Number.NaN, Number.POSITIVE_INFINITY, 1.5]) {
      const { container, unmount } = render(<DirectoryListingCard rank={rank}>a</DirectoryListingCard>);
      expect(container.querySelector("[data-slot=directory-listing-rank]")).toBeNull();
      expect(container.textContent).not.toMatch(/Rank/);
      unmount();
    }
    const { container } = render(<DirectoryListingCard rank={3}>a</DirectoryListingCard>);
    expect(container.textContent).toContain("Rank 3");
  });
});

describe("sentenceExcerpt", () => {
  it("falls back to the default locale for a tag Intl can't read", () => {
    expect(() => sentenceExcerpt("Hola. Adiós. Otra frase larga.", 10, "xx-INVALID-!")).not.toThrow();
    expect(sentenceExcerpt("Hola. Adiós. Otra frase larga.", 10, "xx-INVALID-!")).toBe("Hola.");
  });
});

describe("ComplianceFacts and VerificationCriteria survive bad data", () => {
  it("a null country reads as unknown", () => {
    expect(() => render(<ComplianceFacts dataLocation={{ countries: [null as unknown as string] }} />)).not.toThrow();
  });

  it("an Invalid Date checkedAt reads as not checked", () => {
    const { container } = render(<VerificationCriteria caption="Checks" criteria={[{ level: 1, criterion: "A", status: "met", checkedAt: new Date("x") }]} />);
    expect(container.querySelector("time")).toBeNull();
    expect(container.textContent).toContain("Not checked");
  });
});
