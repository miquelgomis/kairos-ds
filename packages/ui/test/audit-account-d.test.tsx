import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AccountSwitcher } from "../src/components/account-switcher.tsx";
import { DataExportRequest } from "../src/components/data-export-request.tsx";
import { ForgotPasswordForm } from "../src/components/forgot-password-form.tsx";
import { OrgSwitcher } from "../src/components/org-switcher.tsx";
import { SessionList } from "../src/components/session-list.tsx";

// Audit 15 (Account) MEDIA #4, #5 and #6.

describe("ForgotPasswordForm with `sent` controlled", () => {
  it("shows no dead 'Use a different email' button without a handler", () => {
    render(<ForgotPasswordForm sent defaultEmail="i@x.com" />);
    expect(screen.queryByRole("button", { name: "Use a different email" })).toBeNull();
  });

  it("tells the app through sentProps.onChangeEmail", async () => {
    const onChangeEmail = vi.fn();
    render(<ForgotPasswordForm sent defaultEmail="i@x.com" sentProps={{ onChangeEmail }} />);
    await userEvent.click(screen.getByRole("button", { name: "Use a different email" }));
    expect(onChangeEmail).toHaveBeenCalledTimes(1);
  });

  it("uncontrolled, the button still goes back to the form", async () => {
    render(<ForgotPasswordForm onSubmit={async () => undefined} defaultEmail="i@x.com" />);
    await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    await userEvent.click(await screen.findByRole("button", { name: "Use a different email" }));
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
  });
});

describe("invalid dates never break the list", () => {
  it("SessionList renders a session whose lastActiveAt is invalid", () => {
    const { container } = render(
      <SessionList
        sessions={[
          { id: "a", device: "MacBook", lastActiveAt: new Date(), current: true },
          { id: "b", device: "iPhone", lastActiveAt: new Date(NaN) },
        ]}
      />,
    );
    expect(screen.getByText("iPhone")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Invalid|NaN/);
  });

  it("DataExportRequest renders an earlier export with an invalid date", () => {
    render(<DataExportRequest history={[{ id: "h", requestedAt: new Date(NaN), status: "expired" }]} />);
    expect(screen.getByText("Expired")).toBeInTheDocument();
  });
});

describe("switchers never present another account as the current one", () => {
  it("AccountSwitcher with an unknown value shows no account as current", async () => {
    render(<AccountSwitcher value="zzz" accounts={[{ id: "a", name: "Ana" }]} />);
    const trigger = screen.getByRole("button");
    expect(trigger.textContent).not.toContain("Ana");
    expect(trigger.textContent).toContain("Choose an account");
    await userEvent.click(trigger);
    expect(screen.queryByLabelText("Current account")).toBeNull();
    expect(await screen.findByText("Ana")).toBeInTheDocument();
  });

  it("AccountSwitcher still marks a known value", () => {
    render(<AccountSwitcher value="a" accounts={[{ id: "a", name: "Ana" }]} />);
    expect(screen.getByRole("button").textContent).toContain("Ana");
  });

  it("OrgSwitcher with an unknown value shows no organization as current", async () => {
    render(<OrgSwitcher value="zzz" organizations={[{ id: "a", name: "Acme" }]} />);
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveAccessibleName("Choose organization");
    expect(trigger.textContent).not.toContain("Acme");
    await userEvent.click(trigger);
    expect(await screen.findByText("Acme")).toBeInTheDocument();
    expect(screen.queryByLabelText("Current")).toBeNull();
  });
});
