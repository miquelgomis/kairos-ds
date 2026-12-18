import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConnectedAccounts } from "../src/components/connected-accounts.tsx";
import { DangerConfirm, PendingDeletion } from "../src/components/danger-zone.tsx";
import { DataExportRequest } from "../src/components/data-export-request.tsx";
import { EditableFieldRow } from "../src/components/editable-field-row.tsx";
import { Input } from "../src/components/input.tsx";
import { InviteMembers } from "../src/components/invite-members.tsx";
import { MagicLinkSent } from "../src/components/magic-link-sent.tsx";
import { MembersList } from "../src/components/members-list.tsx";
import { OtpVerification } from "../src/components/otp-verification.tsx";
import { PasskeyManager } from "../src/components/passkey-manager.tsx";
import { PermissionsMatrix } from "../src/components/permissions-matrix.tsx";
import { ReauthDialog } from "../src/components/reauth-dialog.tsx";
import { SessionList } from "../src/components/session-list.tsx";
import { SocialLoginButtons } from "../src/components/social-login-buttons.tsx";
import { SsoDomainPrompt } from "../src/components/sso-domain-prompt.tsx";

// Audit 15 (Account) MEDIA #2: a rejected action left an unhandled rejection and said nothing on screen.

const fail = () => vi.fn(() => Promise.reject(new Error("Network down")));
const alertSays = async (text: RegExp | string) => expect((await screen.findByRole("alert")).textContent).toMatch(text);

describe("rejected account actions say so", () => {
  it("ConnectedAccounts disconnect", async () => {
    render(<ConnectedAccounts hasPassword accounts={[{ id: "google", name: "Google", connected: true }]} onDisconnect={fail()} />);
    await userEvent.click(screen.getByRole("button", { name: "Disconnect Google" }));
    await alertSays("Network down");
  });

  it("DataExportRequest request", async () => {
    render(<DataExportRequest onRequest={fail()} />);
    await userEvent.click(screen.getByRole("button", { name: "Request export" }));
    await alertSays("Network down");
  });

  it("DangerConfirm keeps the dialog open and says why", async () => {
    render(<DangerConfirm label="Delete account" title="Delete your account?" onConfirm={fail()} />);
    await userEvent.click(screen.getByRole("button", { name: "Delete account" }));
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete account" }));
    expect((await within(dialog).findByRole("alert")).textContent).toBe("Network down");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("PendingDeletion cancel", async () => {
    render(<PendingDeletion date={new Date(2027, 0, 14)} onCancel={fail()} />);
    await userEvent.click(screen.getByRole("button", { name: "Cancel deletion" }));
    await alertSays("Network down");
  });

  it("EditableFieldRow save", async () => {
    render(
      <EditableFieldRow label="Phone" value="" onSave={fail()}>
        <Input aria-label="Phone number" />
      </EditableFieldRow>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await alertSays("Network down");
  });

  it("InviteMembers invite", async () => {
    const { container } = render(<InviteMembers roles={[{ value: "member", label: "Member" }]} onInvite={fail()} />);
    await userEvent.type(screen.getByPlaceholderText(/ines@acme\.com/), "a@acme.com{Enter}");
    await act(async () => {
      fireEvent.submit(container.querySelector("form")!);
    });
    await alertSays("Network down");
  });

  it("MagicLinkSent resend", async () => {
    render(<MagicLinkSent email="ines@example.com" cooldown={0} onResend={() => Promise.reject(new Error(""))} />);
    await userEvent.click(await screen.findByRole("button", { name: "send it again" }));
    await alertSays("Something went wrong");
  });

  it("MembersList resend invite", async () => {
    render(<MembersList roles={[{ value: "viewer", label: "Viewer" }]} members={[{ id: "3", email: "new@x.com", role: "viewer", status: "invited" }]} onResendInvite={fail()} />);
    await userEvent.click(screen.getByRole("button", { name: "Actions for new@x.com" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Resend invite" }));
    await alertSays("Network down");
  });

  it("OtpVerification resend", async () => {
    render(<OtpVerification cooldown={0} onResend={fail()} />);
    await userEvent.click(await screen.findByRole("button", { name: "Send a new code" }));
    await alertSays("Network down");
  });

  it("OtpVerification verify that throws an Error without a message", async () => {
    render(<OtpVerification onVerify={() => Promise.reject(new Error(""))} />);
    fireEvent.change(screen.getByLabelText("Verification code"), { target: { value: "123456" } });
    expect(await screen.findByText(/That code didn't work/)).toBeInTheDocument();
  });

  it("PasskeyManager rename and remove", async () => {
    render(<PasskeyManager passkeys={[{ id: "k", name: "MacBook", createdAt: new Date(2026, 0, 1) }]} onRename={fail()} onRemove={fail()} />);
    await userEvent.click(screen.getByRole("button", { name: "Rename MacBook" }));
    const field = screen.getByLabelText("Passkey name");
    await userEvent.clear(field);
    await userEvent.type(field, "Laptop{Enter}");
    await alertSays("Network down");
    await userEvent.click(screen.getByRole("button", { name: "Remove MacBook" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove passkey" }));
    await alertSays("Network down");
  });

  it("PermissionsMatrix save keeps the changes and says why", async () => {
    render(
      <PermissionsMatrix
        roles={[{ id: "viewer", label: "Viewer" }]}
        groups={[{ id: "orders", label: "Orders", permissions: [{ id: "view", label: "View" }] }]}
        defaultValue={{ view: ["viewer"] }}
        savedValue={{}}
        onSave={fail()}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save permissions" }));
    await alertSays("Network down");
    expect(screen.getByText("1 change to review")).toBeInTheDocument();
  });

  it("ReauthDialog confirm", async () => {
    render(<ReauthDialog open action="delete the account" onConfirm={fail()} />);
    await userEvent.type(screen.getByLabelText("Password"), "test-value");
    await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(await screen.findByText("Network down")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("SessionList revoke and revoke others", async () => {
    render(
      <SessionList
        sessions={[
          { id: "a", device: "MacBook", lastActiveAt: new Date(), current: true },
          { id: "b", device: "iPhone", lastActiveAt: new Date(Date.now() - 86_400_000) },
        ]}
        onRevoke={fail()}
        onRevokeOthers={fail()}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Sign out of iPhone" }));
    await alertSays("Network down");
    await userEvent.click(screen.getByRole("button", { name: "Sign out of all other sessions" }));
    await userEvent.click(await screen.findByRole("button", { name: "Sign out others" }));
    await alertSays("Network down");
  });

  it("SocialLoginButtons select", async () => {
    render(<SocialLoginButtons providers={[{ id: "google", name: "Google" }]} onSelect={fail()} />);
    await userEvent.click(screen.getByRole("button", { name: /Continue with Google/ }));
    await alertSays("Network down");
  });

  it("SsoDomainPrompt lookup", async () => {
    render(<SsoDomainPrompt onSubmit={fail()} />);
    await userEvent.type(screen.getByLabelText("Work email"), "ines@acme.com");
    await userEvent.click(screen.getByRole("button", { name: "Continue with SSO" }));
    expect(await screen.findByText(/couldn't reach your identity provider/)).toBeInTheDocument();
  });
});
