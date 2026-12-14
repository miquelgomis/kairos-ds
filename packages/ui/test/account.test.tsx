import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AccountHome,
  AccountHomeGrid,
  AccountHomeTile,
  AuthCard,
  AuthCardBody,
  AuthCardHeader,
  AuthCardTitle,
  CheckboxMatrix,
  ConnectedAccounts,
  DangerConfirm,
  EditableFieldGroup,
  EditableFieldRow,
  EMAIL_EXISTS,
  ForgotPasswordForm,
  Input,
  MagicLinkSent,
  MembersList,
  NotificationPreferences,
  OtpVerification,
  PasswordRequirements,
  PermissionsMatrix,
  ProfileCompleteness,
  ResetPasswordForm,
  SessionList,
  SettingsCard,
  SettingsNav,
  SignInForm,
  SignUpForm,
  SocialLoginButtons,
  TwoFactorSetup,
  VerificationBadge,
  checkPassword,
  diffPermissions,
  groupSecret,
  maskEmail,
  maskPhoneTail,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

// input-otp probes for password managers with elementFromPoint, which jsdom lacks.
document.elementFromPoint ??= () => null;

describe("helpers", () => {
  it("mask and group", () => {
    expect(maskEmail("ines@example.com")).toBe("i•••@example.com");
    expect(maskPhoneTail("+34 600 123 812")).toBe("•• ••• 812");
    expect(groupSecret("JBSWY3DPEHPK3PXP")).toBe("JBSW Y3DP EHPK 3PXP");
    expect(checkPassword("Tidewater2026!").valid).toBe(true);
    expect(checkPassword("short").valid).toBe(false);
    expect(diffPermissions({ a: ["x"] }, { a: ["y"] })).toEqual([
      { permission: "a", role: "y", granted: true },
      { permission: "a", role: "x", granted: false },
    ]);
  });
});

describe("Auth screens", () => {
  it("sign-in validates, submits, shows a vague error and is axe-clean", async () => {
    const onSubmit = vi.fn(async () => "That email and password don't match.");
    const { container } = render(
      <AuthCard>
        <AuthCardHeader><AuthCardTitle>Sign in</AuthCardTitle></AuthCardHeader>
        <AuthCardBody>
          <SignInForm onSubmit={onSubmit} forgotPassword={<a href="/forgot">Forgot password?</a>} social={<SocialLoginButtons providers={[{ id: "google", name: "Google", lastUsed: true }]} />} />
        </AuthCardBody>
      </AuthCard>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Continue with Google/ })).toHaveAccessibleDescription(/Last used/);
    const email = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("autocomplete", "username webauthn");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(email).toHaveFocus();
    expect(email).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(email, "ines@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "nope");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(onSubmit).toHaveBeenCalledWith({ email: "ines@example.com", password: "nope", remember: true });
    expect(await screen.findByText("That email and password don't match.")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("sign-up offers sign-in when the email exists", async () => {
    render(<SignUpForm withName={false} terms="I agree" signIn={<a href="/in">Sign in</a>} onSubmit={async () => EMAIL_EXISTS} />);
    await userEvent.type(screen.getByLabelText("Email"), "ines@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "Tidewater2026!");
    await userEvent.click(screen.getByRole("checkbox", { name: "I agree" }));
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("You already have an account")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toBeInTheDocument();
  });

  it("password requirements tick live", () => {
    const { rerender } = render(<PasswordRequirements password="" />);
    expect(screen.getAllByRole("listitem").every((li) => li.dataset.state === "unmet")).toBe(true);
    rerender(<PasswordRequirements password="Tidewater2026!" breached={false} />);
    expect(screen.getAllByRole("listitem").every((li) => li.dataset.state === "met")).toBe(true);
  });

  it("forgot password shows the same sent state", async () => {
    render(<ForgotPasswordForm onSubmit={async () => undefined} />);
    await userEvent.type(screen.getByLabelText("Email"), "who@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByText("who@example.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /send again in/i })).toBeDisabled();
  });

  it("reset password checks the confirmation", async () => {
    const onSubmit = vi.fn();
    render(<ResetPasswordForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText("New password"), "Tidewater2026!");
    await userEvent.type(screen.getByLabelText("Confirm new password"), "Tidewater2026?");
    await userEvent.click(screen.getByRole("button", { name: "Set new password" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("The passwords don't match.")).toBeInTheDocument();
  });

  it("magic link resend counts down", async () => {
    vi.useFakeTimers();
    render(<MagicLinkSent email="ines@example.com" cooldown={3} onResend={() => {}} />);
    expect(screen.getByRole("button", { name: /send again in 3 s/ })).toBeDisabled();
    act(() => vi.advanceTimersByTime(3500));
    expect(screen.getByRole("button", { name: "send it again" })).toBeEnabled();
    vi.useRealTimers();
  });

  it("OTP auto-submits and clears on error", async () => {
    const onVerify = vi.fn(async (code: string) => (code === "123456" ? undefined : "That code didn't work."));
    render(<OtpVerification destination="•• 812" onVerify={onVerify} />);
    const input = screen.getByLabelText("Verification code");
    await userEvent.type(input, "111111");
    expect(onVerify).toHaveBeenCalledWith("111111");
    expect(await screen.findByText(/That code didn't work/)).toBeInTheDocument();
    expect(input).toHaveValue("");
  });
});

describe("Security", () => {
  it("2FA wizard gates finishing on saved codes", async () => {
    const onComplete = vi.fn();
    render(<TwoFactorSetup secret="JBSWY3DPEHPK3PXP" recoveryCodes={["AAAA-1111", "BBBB-2222"]} onVerify={async () => undefined} onComplete={onComplete} />);
    expect(screen.getByText("JBSW Y3DP EHPK 3PXP")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    // Set the value in one go, as a paste or autofill does: input-otp's jsdom selection tracking is unreliable for per-key typing.
    fireEvent.change(screen.getByLabelText("Verification code"), { target: { value: "123456" } });
    expect(await screen.findByRole("list", { name: "Recovery codes" }, { timeout: 4000 })).toBeInTheDocument();
    const finish = screen.getByRole("button", { name: "Turn on two-step verification" });
    expect(finish).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox", { name: /I saved my recovery codes/ }));
    await userEvent.click(finish);
    expect(onComplete).toHaveBeenCalled();
  }, 10_000);

  it("session list signs out one device", async () => {
    const onRevoke = vi.fn();
    render(
      <SessionList
        sessions={[
          { id: "a", device: "MacBook", lastActiveAt: new Date(), current: true },
          { id: "b", device: "iPhone", lastActiveAt: new Date(Date.now() - 86_400_000) },
        ]}
        onRevoke={onRevoke}
      />,
    );
    expect(screen.queryByRole("button", { name: "Sign out of MacBook" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Sign out of iPhone" }));
    expect(onRevoke).toHaveBeenCalledWith("b");
  });

  it("connected accounts keep the last sign-in method", () => {
    render(<ConnectedAccounts accounts={[{ id: "google", name: "Google", connected: true }]} onDisconnect={() => {}} />);
    expect(screen.getByRole("button", { name: "Disconnect Google" })).toBeDisabled();
  });

  it("danger confirm needs the typed text", async () => {
    const onConfirm = vi.fn();
    render(<DangerConfirm label="Delete account" title="Delete your account?" confirmText="ines" consequences={["Bookings are cancelled."]} onConfirm={onConfirm} />);
    await userEvent.click(screen.getByRole("button", { name: "Delete account" }));
    const dialog = await screen.findByRole("alertdialog");
    const confirm = within(dialog).getByRole("button", { name: "Delete account" });
    expect(confirm).toBeDisabled();
    await userEvent.type(within(dialog).getByRole("textbox"), "ines");
    await userEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalled();
  });
});

describe("Settings", () => {
  it("editable rows: one open at a time, focus moves in and back", async () => {
    const onSave = vi.fn();
    render(
      <EditableFieldGroup>
        <EditableFieldRow label="Legal name" value="Ines Rocha" onSave={onSave}>
          <Input aria-label="Full name" defaultValue="Ines Rocha" />
        </EditableFieldRow>
        <EditableFieldRow label="Phone" value="" onSave={onSave}>
          <Input aria-label="Phone" />
        </EditableFieldRow>
      </EditableFieldGroup>,
    );
    const edit = screen.getByRole("button", { name: "Edit" });
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
    await userEvent.click(edit);
    expect(edit).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
    await act(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    expect(screen.getByLabelText("Full name")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Edit" })).toHaveAttribute("aria-expanded", "false");
  });

  it("settings card shows unsaved changes", () => {
    render(<SettingsCard dirty onSave={() => {}} onDiscard={() => {}}><Input aria-label="Name" /></SettingsCard>);
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  it("settings nav marks the current page and filters", async () => {
    render(<SettingsNav searchable value="security" groups={[{ label: "Account", items: [{ id: "profile", label: "Profile", href: "#p" }, { id: "security", label: "Security", href: "#s", keywords: "password" }] }]} />);
    expect(screen.getByRole("link", { name: "Security" })).toHaveAttribute("aria-current", "page");
    await userEvent.type(screen.getByRole("searchbox", { name: "Search settings" }), "password");
    expect(screen.queryByRole("link", { name: "Profile" })).toBeNull();
  });
});

describe("Matrices", () => {
  const columns = [{ id: "email", label: "Email" }, { id: "push", label: "Push" }];

  it("checkbox matrix: group toggle, arrow keys, locked cells, axe", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <CheckboxMatrix
        caption="Notifications"
        columns={columns}
        groups={[{ id: "g", label: "Trips", rows: [{ id: "a", label: "Messages" }, { id: "b", label: "Reminders" }] }]}
        getCell={(row, col) => (row === "b" && col === "push" ? { locked: true, reason: "Required" } : undefined)}
        onValueChange={onChange}
      />,
    );
    const all = screen.getByRole("checkbox", { name: "Trips: all email" });
    await userEvent.click(all);
    expect(onChange).toHaveBeenLastCalledWith({ a: ["email"], b: ["email"] });
    const cell = screen.getByRole("checkbox", { name: "Messages, Email" });
    cell.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("checkbox", { name: "Messages, Push" })).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    // the locked cell below is skipped: focus stays
    expect(screen.getByRole("checkbox", { name: "Messages, Push" })).toHaveFocus();
    expect(screen.getByRole("checkbox", { name: "Reminders, Push (locked: Required)" })).toBeDisabled();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("notification preferences lock required channels and unsubscribe marketing", async () => {
    const onChange = vi.fn();
    render(
      <NotificationPreferences
        groups={[{ id: "g", label: "All", topics: [{ id: "sec", label: "Security", required: ["email"] }, { id: "deals", label: "Deals", marketing: true }] }]}
        defaultValue={{ deals: ["email", "push"] }}
        onValueChange={onChange}
      />,
    );
    expect(screen.getByRole("checkbox", { name: /Security, Email \(locked/ })).toBeChecked();
    await userEvent.click(screen.getByRole("button", { name: "Unsubscribe from marketing" }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ deals: [] }));
  });

  it("permissions matrix shows inheritance and a review", async () => {
    render(
      <PermissionsMatrix
        roles={[{ id: "owner", label: "Owner", locked: true }, { id: "admin", label: "Admin", inherits: "viewer" }, { id: "viewer", label: "Viewer" }]}
        groups={[{ id: "orders", label: "Orders", permissions: [{ id: "view", label: "View" }, { id: "refund", label: "Refund" }] }]}
        defaultValue={{ view: ["viewer"] }}
        onSave={() => {}}
      />,
    );
    expect(screen.getByRole("checkbox", { name: "View, Admin (inherited from Viewer: Inherited from Viewer)" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /Refund, Owner \(locked/ })).toBeChecked();
    await userEvent.click(screen.getByRole("checkbox", { name: "Refund, Admin" }));
    expect(screen.getByText("1 change to review")).toBeInTheDocument();
    expect(screen.getByText(/gains/)).toHaveTextContent("Admin gains Orders: Refund");
  });
});

describe("Profile and team", () => {
  it("profile completeness reports a meter", () => {
    render(<ProfileCompleteness items={[{ id: "a", label: "Photo", done: true }, { id: "b", label: "Phone", done: false, actionLabel: "Verify", onClick: () => {} }]} />);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "50");
    expect(screen.getByRole("button", { name: "Verify" })).toBeInTheDocument();
  });

  it("verification badge opens what was checked", async () => {
    render(<VerificationBadge kind="identity" details="ID and selfie" />);
    await userEvent.click(screen.getByRole("button", { name: "Identity verified: details" }));
    expect(await screen.findByText("ID and selfie")).toBeInTheDocument();
  });

  it("members list names its controls and is axe-clean", async () => {
    const { container } = render(
      <MembersList
        roles={[{ value: "admin", label: "Admin" }, { value: "viewer", label: "Viewer" }]}
        members={[
          { id: "1", name: "Ines", email: "ines@x.com", role: "admin", you: true, owner: true },
          { id: "2", name: "Theo", email: "theo@x.com", role: "viewer", twoFactor: false },
          { id: "3", email: "new@x.com", role: "viewer", status: "invited" },
        ]}
        onRoleChange={() => {}}
        onRemove={() => {}}
        onRevokeInvite={() => {}}
      />,
    );
    expect(screen.getByRole("combobox", { name: "Role for Theo" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actions for new@x.com" })).toBeInTheDocument();
    expect(screen.getByText("No 2FA")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("account home tiles are links", () => {
    render(
      <AccountHome name="Account">
        <AccountHomeGrid>
          <AccountHomeTile href="#p" title="Personal info" description="Name and phone" />
        </AccountHomeGrid>
      </AccountHome>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Account" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Personal info/ })).toHaveAttribute("href", "#p");
  });
});

void React;
