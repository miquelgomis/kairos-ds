import * as React from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Tour } from "../src/components/tour.tsx";
import { Popconfirm } from "../src/components/popconfirm.tsx";
import { Button } from "../src/components/button.tsx";

// Audit 05 (Overlays) · 0.4.18: Tour selector and step, Popconfirm sync throw, Dialog RTL.
describe("Overlays audit 2", () => {
  afterEach(() => vi.restoreAllMocks());

  it("Tour with a malformed target selector renders the step centred instead of throwing (ALTA 1)", () => {
    expect(() => render(<Tour defaultOpen steps={[{ target: "[[[invalid", title: "Hello" }]} />)).not.toThrow();
    expect(screen.getByRole("dialog")).toHaveTextContent("Hello");
  });

  it("Tour with step={NaN} shows the first step (MEDIA 1)", () => {
    render(<Tour defaultOpen step={NaN} steps={[{ title: "S1" }, { title: "S2" }]} />);
    expect(screen.getByRole("dialog")).toHaveTextContent("S1");
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
  });

  it("Popconfirm says so when onConfirm throws synchronously (MEDIA 2)", async () => {
    const user = userEvent.setup();
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      render(
        <Popconfirm
          title="Delete?"
          onConfirm={() => {
            throw new Error("sync");
          }}
        >
          <Button>Delete</Button>
        </Popconfirm>,
      );
      await user.click(screen.getByRole("button", { name: "Delete" }));
      const dialog = await screen.findByRole("alertdialog");
      const confirmButton = Array.from(dialog.querySelectorAll("button")).at(-1)!;
      await user.click(confirmButton);
      await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
      await new Promise((r) => setTimeout(r, 0));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
    }
  });

  it("Dialog close button and header gap are logical, so they mirror in RTL (MEDIA 3)", () => {
    const source = readFileSync(join(import.meta.dirname, "../src/components/dialog.tsx"), "utf8");
    expect(source).not.toMatch(/\bright-4\b/);
    expect(source).not.toMatch(/\bpr-8\b/);
    expect(source).toMatch(/\bend-4\b/);
    expect(source).toMatch(/\bpe-8\b/);
  });
});
