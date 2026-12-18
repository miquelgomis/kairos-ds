import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InviteMembers } from "../src/components/invite-members.tsx";
import { SignInForm } from "../src/components/sign-in-form.tsx";
import { SsoDomainPrompt } from "../src/components/sso-domain-prompt.tsx";

// Audit 15 (Account) ALTA #1 and MEDIA #1: submitting with Enter bypassed the disabled or busy button.

const addEmail = async (address: string) => {
  const input = screen.getByPlaceholderText(/ines@acme\.com/);
  await userEvent.type(input, `${address}{Enter}`);
};

describe("InviteMembers checks seats and role on submit, not only on the button", () => {
  it("never invites past the seats left", async () => {
    const onInvite = vi.fn();
    const { container } = render(<InviteMembers roles={[{ value: "member", label: "Member" }]} seatsLeft={0} onInvite={onInvite} />);
    await addEmail("a@acme.com");
    expect(screen.getByRole("button", { name: /Send invite/ })).toBeDisabled();
    await act(async () => {
      fireEvent.submit(container.querySelector("form")!);
    });
    expect(onInvite).not.toHaveBeenCalled();
  });

  it("never invites without a role", async () => {
    const onInvite = vi.fn();
    const { container } = render(<InviteMembers roles={[{ value: "member", label: "Member", disabled: true }]} onInvite={onInvite} />);
    await addEmail("a@acme.com");
    await act(async () => {
      fireEvent.submit(container.querySelector("form")!);
    });
    expect(onInvite).not.toHaveBeenCalled();
  });

  it("still invites when there are seats", async () => {
    const onInvite = vi.fn();
    const { container } = render(<InviteMembers roles={[{ value: "member", label: "Member" }]} seatsLeft={2} onInvite={onInvite} />);
    await addEmail("a@acme.com");
    await act(async () => {
      fireEvent.submit(container.querySelector("form")!);
    });
    expect(onInvite).toHaveBeenCalledTimes(1);
  });
});

describe("auth forms run one submit at a time", () => {
  it("SignInForm ignores a second Enter while the first is pending", async () => {
    const onSubmit = vi.fn(() => new Promise<undefined>(() => {}));
    const { container } = render(<SignInForm onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ines@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "test-value" } });
    const form = container.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("SsoDomainPrompt ignores a second Enter while detecting", async () => {
    const onSubmit = vi.fn(() => new Promise<void>(() => {}));
    const { container } = render(<SsoDomainPrompt onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText("Work email"), { target: { value: "ines@acme.com" } });
    const form = container.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
