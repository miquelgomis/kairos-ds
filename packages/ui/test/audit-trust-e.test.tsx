// Audit 14 · Trust & control: invalid dates and NaN (MEDIA 6), AuditLog RTL (MEDIA 8).
import { render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";
import {
  Approval,
  ApprovalActions,
  ApprovalTitle,
  AuditLog,
  Confidence,
  HumanCall,
  HumanCallStatus,
  PermissionRequest,
  PermissionRequestActions,
  PermissionRequestTitle,
} from "../src/index.ts";

describe("MEDIA 6: invalid dates never throw, NaN is never shown", () => {
  it("Approval with decidedAt NaN renders the record without a time", () => {
    const { container } = render(
      <Approval status="approved" decidedAt={Number.NaN} requestedAt={Date.UTC(2026, 0, 1)} decidedBy="you">
        <ApprovalTitle>Deploy?</ApprovalTitle>
        <ApprovalActions />
      </Approval>,
    );
    expect(screen.getByText(/Approved/)).toBeInTheDocument();
    expect(container.querySelector("time")).toBeNull();
    expect(container.textContent).not.toMatch(/NaN/);
  });

  it("PermissionRequest with decidedAt Invalid Date renders the record without a time", () => {
    const { container } = render(
      <PermissionRequest status="allowed" decidedAt={new Date("nope")} requestedAt={Date.UTC(2026, 0, 1)}>
        <PermissionRequestTitle>Read files?</PermissionRequestTitle>
        <PermissionRequestActions />
      </PermissionRequest>,
    );
    expect(container.querySelector("time")).toBeNull();
    expect(container.textContent).not.toMatch(/NaN/);
  });

  it("AuditLog with an entry at NaN renders it without a time", () => {
    const { container } = render(
      <AuditLog
        entries={[
          { id: "1", at: Number.NaN, actor: { name: "shopper", type: "agent" }, action: "Requested permission" },
          { id: "2", at: Date.UTC(2026, 0, 1), actor: { name: "Ana", type: "human" }, action: "Allowed purchase" },
        ]}
      />,
    );
    expect(screen.getByText("Requested permission")).toBeInTheDocument();
    expect(container.querySelectorAll("time")).toHaveLength(1);
  });

  it("HumanCall with nextRetryAt NaN renders without a countdown", () => {
    const { container } = render(
      <HumanCall status="queued" nextRetryAt={Number.NaN} to="+34600111412">
        <HumanCallStatus />
      </HumanCall>,
    );
    expect(container.textContent).not.toMatch(/NaN/);
  });

  it("Confidence with a NaN probability shows no percentage", () => {
    for (const variant of ["inline", "block"] as const) {
      const { container, unmount } = render(<Confidence level="medium" variant={variant} calibrated={{ probability: Number.NaN, basis: "on 1,204 past answers" }} />);
      expect(container.textContent).not.toMatch(/NaN/);
      unmount();
    }
  });
});

describe("MEDIA 8: AuditLog uses logical sides (RTL)", () => {
  it("no physical alignment, padding or positioning", () => {
    const physical = /(^|\s)(?:[a-z-]+:)*(?:text-left|text-right|ml-[\w.]+|mr-[\w.]+|pl-[\w.]+|pr-[\w.]+|left-[\w.]+|right-[\w.]+)(?=\s|$)/;
    const { container } = render(
      <AuditLog
        entries={[
          { id: "1", at: Date.UTC(2026, 0, 1), actor: { name: "shopper", type: "agent" }, action: "Edited", target: "a.ts" },
          { id: "2", at: Date.UTC(2026, 0, 2), actor: { name: "Ana", type: "human" }, action: "Allowed", outcome: "allowed" },
        ]}
      />,
    );
    for (const el of container.querySelectorAll("[class]")) expect(el.getAttribute("class"), el.outerHTML.slice(0, 80)).not.toMatch(physical);
  });
});
