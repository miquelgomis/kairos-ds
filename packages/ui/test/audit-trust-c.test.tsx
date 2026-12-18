// Audit 14 · Trust & control: PermissionRequest grants (MEDIA 3), ErrorRecovery focus (MEDIA 4),
// aria-describedby on Approval and ErrorRecovery (MEDIA 7).
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Approval,
  ApprovalActions,
  ApprovalApprove,
  ApprovalDescription,
  ApprovalTitle,
  ErrorRecovery,
  ErrorRecoveryActions,
  ErrorRecoveryCause,
  ErrorRecoveryRetryWithChanges,
  ErrorRecoveryTitle,
  PermissionRequest,
  PermissionRequestActions,
  PermissionRequestTitle,
} from "../src/index.ts";

describe("MEDIA 3: PermissionRequest never grants a duration it did not offer", () => {
  it("with grants={[]} Allow is disabled and no grant is decided", async () => {
    const decide = vi.fn();
    render(
      <PermissionRequest status="pending" grants={[]} onDecision={decide}>
        <PermissionRequestTitle>Read ~/Documents?</PermissionRequestTitle>
        <PermissionRequestActions />
      </PermissionRequest>,
    );
    const allow = screen.getByRole("button", { name: "Allow" });
    expect(allow).toBeDisabled();
    await userEvent.click(allow);
    expect(decide).not.toHaveBeenCalled();
  });

  it("a defaultGrant outside grants falls back to the first offered", async () => {
    const decide = vi.fn();
    render(
      <PermissionRequest status="pending" grants={["once"]} defaultGrant="always" onDecision={decide}>
        <PermissionRequestTitle>Spend €240?</PermissionRequestTitle>
        <PermissionRequestActions />
      </PermissionRequest>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Allow" }));
    expect(decide).toHaveBeenCalledWith({ allowed: true, grant: "once" });
  });

  it("a controlled grant outside grants falls back too", async () => {
    const decide = vi.fn();
    render(
      <PermissionRequest status="pending" grants={["once", "session"]} grant="always" onDecision={decide}>
        <PermissionRequestTitle>Reach api.example.com?</PermissionRequestTitle>
        <PermissionRequestActions />
      </PermissionRequest>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Allow" }));
    expect(decide).toHaveBeenCalledWith({ allowed: true, grant: "once" });
  });
});

describe("MEDIA 4: ErrorRecovery keeps focus after submitting the instruction", () => {
  it("focus returns to Try differently, not body", async () => {
    const onSubmit = vi.fn();
    render(
      <ErrorRecovery>
        <ErrorRecoveryTitle>The page did not load</ErrorRecoveryTitle>
        <ErrorRecoveryActions>
          <ErrorRecoveryRetryWithChanges onSubmit={onSubmit} />
        </ErrorRecoveryActions>
      </ErrorRecovery>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Try differently" }));
    await userEvent.keyboard("Use staging");
    await userEvent.click(screen.getByRole("button", { name: "Retry with this" }));
    expect(onSubmit).toHaveBeenCalledWith("Use staging");
    expect(screen.getByRole("button", { name: "Try differently" })).toHaveFocus();
  });
});

describe("MEDIA 7: aria-describedby only points at a mounted, shown part", () => {
  it("Approval without ApprovalDescription has no aria-describedby", () => {
    const { container } = render(
      <Approval status="pending">
        <ApprovalTitle>Deploy?</ApprovalTitle>
        <ApprovalActions>
          <ApprovalApprove />
        </ApprovalActions>
      </Approval>,
    );
    expect(container.querySelector("[data-slot=approval]")).not.toHaveAttribute("aria-describedby");
  });

  it("Approval points at its description while pending, and not once it is hidden", () => {
    const view = (status: "pending" | "approved") => (
      <Approval status={status}>
        <ApprovalTitle>Deploy?</ApprovalTitle>
        <ApprovalDescription>Tests run after.</ApprovalDescription>
      </Approval>
    );
    const { container, rerender } = render(view("pending"));
    const section = container.querySelector("[data-slot=approval]")!;
    const id = section.getAttribute("aria-describedby");
    expect(id && document.getElementById(id)).toHaveTextContent("Tests run after.");
    rerender(view("approved"));
    expect(section).not.toHaveAttribute("aria-describedby");
  });

  it("ErrorRecovery without a cause, or once resolved, has no aria-describedby", () => {
    const { container, rerender } = render(
      <ErrorRecovery>
        <ErrorRecoveryTitle>Stopped</ErrorRecoveryTitle>
      </ErrorRecovery>,
    );
    const section = container.querySelector("[data-slot=error-recovery]")!;
    expect(section).not.toHaveAttribute("aria-describedby");
    rerender(
      <ErrorRecovery>
        <ErrorRecoveryTitle>Stopped</ErrorRecoveryTitle>
        <ErrorRecoveryCause>It timed out.</ErrorRecoveryCause>
      </ErrorRecovery>,
    );
    const id = section.getAttribute("aria-describedby");
    expect(id && document.getElementById(id)).toHaveTextContent("It timed out.");
    rerender(
      <ErrorRecovery status="resolved">
        <ErrorRecoveryTitle>Stopped</ErrorRecoveryTitle>
        <ErrorRecoveryCause>It timed out.</ErrorRecoveryCause>
      </ErrorRecovery>,
    );
    expect(section).not.toHaveAttribute("aria-describedby");
  });
});
