import * as React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InviteMembers } from "../src/components/invite-members.tsx";
import { ProfileCard } from "../src/components/profile-card.tsx";
import { SettingsCard, UnsavedChangesBar } from "../src/components/settings-section.tsx";

// Audit round 2 · 15 Account.

describe("SettingsCard and UnsavedChangesBar catch a rejected onSave", () => {
  it("SettingsCard shows the rejection in an alert and stays dirty", async () => {
    const onSave = vi.fn(async () => {
      throw new Error("down");
    });
    render(
      <SettingsCard dirty onSave={onSave}>
        <input aria-label="Name" />
      </SettingsCard>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("alert")).toHaveTextContent("down");
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
  });

  it("SettingsCard uses the fallback label for a rejection without a message", async () => {
    render(<SettingsCard dirty onSave={() => Promise.reject("nope")} labels={{ error: "No se pudo guardar" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo guardar");
  });

  it("UnsavedChangesBar shows the rejection in an alert", async () => {
    render(
      <UnsavedChangesBar
        open
        onSave={async () => {
          throw new Error("server down");
        }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("server down");
  });

  it("a save that succeeds shows no alert", async () => {
    const onSave = vi.fn(async () => {});
    render(<SettingsCard dirty onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("InviteMembers with a corrupt seatsLeft", () => {
  it("seatsLeft NaN blocks sending and never prints NaN", async () => {
    const onInvite = vi.fn();
    const { container } = render(<InviteMembers roles={[{ value: "member", label: "Member" }]} seatsLeft={NaN} onInvite={onInvite} />);
    await userEvent.type(screen.getByPlaceholderText(/ines@acme\.com/), "a@acme.com{Enter}");
    await act(async () => {
      fireEvent.submit(container.querySelector("form")!);
    });
    expect(onInvite).not.toHaveBeenCalled();
    expect(container.textContent).not.toMatch(/NaN/);
  });
});

describe("ProfileCard stats", () => {
  it("prints a dash for NaN and Infinity", () => {
    const { container } = render(
      <ProfileCard
        name="Ana"
        stats={[
          { label: "Reviews", value: NaN },
          { label: "Sales", value: Infinity },
          { label: "Years", value: 3 },
        ]}
      />,
    );
    expect(container.textContent).not.toMatch(/NaN|Infinity/);
    expect(container.textContent).toContain("3");
  });
});
