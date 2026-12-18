// Audit 16 · Commerce: PromoBannerCode never claims a copy the clipboard refused (MEDIA 1).
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PromoBannerCode } from "../src/areas/commerce.ts";

const announcer = () => document.querySelector("[data-kairos-announcer]");

async function press(button: HTMLElement) {
  await act(async () => {
    fireEvent.click(button);
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 80));
  });
}

afterEach(() => {
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
});

describe("MEDIA 1: PromoBannerCode only says copied when it was", () => {
  it("a rejected writeText is not announced as copied", async () => {
    const writeText = vi.fn().mockRejectedValue(new DOMException("denied", "NotAllowedError"));
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<PromoBannerCode code="TEST10" />);
    const button = screen.getByRole("button", { name: "Copy code TEST10" });
    await press(button);
    expect(writeText).toHaveBeenCalledWith("TEST10");
    expect(button).toHaveAttribute("data-state", "idle");
    expect(announcer()?.textContent).not.toContain("copied.");
    expect(announcer()).toHaveTextContent("Couldn't copy. Select TEST10 and copy it by hand.");
  });

  it("a missing clipboard is not announced as copied", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    render(<PromoBannerCode code="TEST20" labels={{ copyFailed: (c) => `Copia ${c} a mano.` }} />);
    const button = screen.getByRole("button", { name: "Copy code TEST20" });
    await press(button);
    expect(button).toHaveAttribute("data-state", "idle");
    expect(announcer()).toHaveTextContent("Copia TEST20 a mano.");
  });

  it("a successful copy still confirms", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<PromoBannerCode code="TEST30" />);
    const button = screen.getByRole("button", { name: "Copy code TEST30" });
    await press(button);
    expect(button).toHaveAttribute("data-state", "copied");
    expect(announcer()).toHaveTextContent("Code TEST30 copied.");
  });
});
