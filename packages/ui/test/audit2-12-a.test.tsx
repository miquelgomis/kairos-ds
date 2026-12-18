import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Feedback } from "../src/components/feedback.tsx";
import { PromptInput, PromptInputSubmit, PromptInputTextarea, PromptInputToolbar } from "../src/components/prompt-input.tsx";

// Audit2 12 (Conversation) #1: a draft typed while an async send was pending was wiped when it
// resolved; a synchronous throw from onSend escaped; Feedback thanked for a rating never sent.

function Composer({ onSend }: { onSend: () => unknown }) {
  return (
    <PromptInput onSend={onSend}>
      <PromptInputTextarea />
      <PromptInputToolbar><PromptInputSubmit /></PromptInputToolbar>
    </PromptInput>
  );
}

describe("PromptInput races", () => {
  it("keeps a draft typed while the send was pending", async () => {
    let resolve!: (v: unknown) => void;
    const onSend = vi.fn(() => new Promise((r) => (resolve = r)));
    render(<Composer onSend={onSend} />);
    const box = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(box, "first{Enter}");
    expect(onSend).toHaveBeenCalledOnce();
    await userEvent.clear(box);
    await userEvent.type(box, "next draft");
    await act(async () => resolve(undefined));
    await waitFor(() => expect(screen.getByRole("button", { name: "Send" })).not.toHaveAttribute("aria-busy"));
    expect(box).toHaveValue("next draft");
  });

  it("still clears the sent text when nothing changed", async () => {
    let resolve!: (v: unknown) => void;
    render(<Composer onSend={() => new Promise((r) => (resolve = r))} />);
    const box = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(box, "hello{Enter}");
    await act(async () => resolve(undefined));
    await waitFor(() => expect(box).toHaveValue(""));
  });

  it("a synchronous throw keeps the text and shows the error", async () => {
    render(<Composer onSend={() => { throw new Error("boom"); }} />);
    const box = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(box, "Keep me{Enter}");
    await waitFor(() => expect(screen.getByText(/could not be sent/)).toBeInTheDocument());
    expect(box).toHaveValue("Keep me");
  });
});

describe("Feedback race", () => {
  it("does not thank for a rating changed while the reason form was sending", async () => {
    let resolve!: (v: unknown) => void;
    render(<Feedback onSubmit={() => new Promise((r) => (resolve = r))} />);
    await userEvent.click(screen.getByRole("button", { name: "Bad response" }));
    await userEvent.click(screen.getByRole("button", { name: "Too long" }));
    await userEvent.click(screen.getByRole("button", { name: "Send feedback" }));
    await userEvent.click(screen.getByRole("button", { name: "Good response" }));
    await act(async () => resolve(undefined));
    expect(screen.queryByText("Thanks, noted.")).toBeNull();
  });
});
