// Audit 18 · Directory (0.4.17): VoteButton with a NaN count (MEDIA 1) and unsafe vendor URLs (MEDIA 2).
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { ComplianceFacts } from "../src/components/compliance-facts.tsx";
import { DirectoryListingCard, DirectoryListingTitle } from "../src/components/directory-listing-card.tsx";
import { VerificationBadge } from "../src/components/verification-badge.tsx";
import { VoteButton } from "../src/components/vote-button.tsx";

describe("MEDIA 1: VoteButton with a count that is not a number", () => {
  it("renders 0 instead of looping (NaN never equals itself)", () => {
    render(<VoteButton count={Number.NaN} itemName="X" />);
    const button = screen.getByRole("button");
    expect(button.textContent).not.toMatch(/NaN/);
    expect(button).toHaveAccessibleName(/^0, Upvote X$/);
  });

  it("readOnly and Infinity render without NaN or Infinity", () => {
    const { container } = render(<VoteButton count={Number.POSITIVE_INFINITY} readOnly itemName="X" />);
    expect(container.textContent).not.toMatch(/NaN|∞|Infinity/);
  });
});

describe("MEDIA 2: unsafe URLs from vendor data are never linked", () => {
  it("ComplianceFacts drops data: documents and certification hrefs", () => {
    const { container } = render(
      <ComplianceFacts
        documents={[
          { label: "Privacy policy", value: "data:text/html,<script>alert(1)</script>" },
          { label: "Terms", value: "https://example.com/terms" },
        ]}
        certifications={[{ name: "ISO 27001", source: "declared", href: "javascript:alert(1)" }]}
      />,
    );
    const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["https://example.com/terms"]);
    expect(screen.getByText("Privacy policy")).toBeInTheDocument();
    expect(screen.getByText("ISO 27001")).toBeInTheDocument();
  });

  it("DirectoryListingCard and DirectoryListingTitle drop data: and javascript: hrefs", () => {
    const { container } = render(
      <>
        <DirectoryListingCard href="data:text/html,x">
          <DirectoryListingTitle>Northwind</DirectoryListingTitle>
        </DirectoryListingCard>
        <DirectoryListingCard href="https://example.com/a">
          <DirectoryListingTitle href="javascript:alert(1)">Acme</DirectoryListingTitle>
        </DirectoryListingCard>
      </>,
    );
    expect(container.querySelectorAll("a")).toHaveLength(0);
    expect(screen.getByText("Northwind")).toBeInTheDocument();
    expect(container.querySelectorAll("[data-interactive]")).toHaveLength(1);
  });

  it("VerificationBadge drops an unsafe methodologyHref", async () => {
    const user = userEvent.setup();
    render(<VerificationBadge kind="identity" status="verified" details="Checked against a passport" methodologyHref="data:text/html,x" />);
    await user.click(screen.getByRole("button"));
    expect(document.querySelector("[data-slot=verification-badge-methodology]")).toBeNull();
  });
});
