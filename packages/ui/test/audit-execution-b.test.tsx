import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Checkpoint } from "../src/components/checkpoint.tsx";

// Audit 13 (Execution) #2: a rejected restore unmounted the confirm panel and dropped focus to body.

describe("Checkpoint keeps focus when restoring fails", () => {
  it("returns focus to Restore to here after onRestore rejects", async () => {
    render(<Checkpoint label="Before editing" onRestore={() => Promise.reject(new Error("no"))} />);
    fireEvent.click(screen.getByRole("button", { name: "Restore to here" }));
    const confirm = screen.getByRole("button", { name: "Restore" });
    expect(document.activeElement).toBe(confirm);
    await act(async () => {
      fireEvent.click(confirm);
    });
    const restore = screen.getByRole("button", { name: "Restore to here" });
    expect(document.activeElement).toBe(restore);
  });
});
