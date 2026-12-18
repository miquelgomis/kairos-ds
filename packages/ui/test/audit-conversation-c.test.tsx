import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Feedback } from "../src/components/feedback.tsx";
import { PromptInput, PromptInputSubmit, PromptInputTextarea, PromptInputToolbar } from "../src/components/prompt-input.tsx";

// Audit 12 (Conversation) #3: an async onSend that rejected cleared the message anyway, and
// Feedback thanked the person even when onSubmit rejected.

function Composer({ onSend }: { onSend: () => unknown }) {
  return (
    <PromptInput onSend={onSend}>
      <PromptInputTextarea />
      <PromptInputToolbar><PromptInputSubmit /></PromptInputToolbar>
    </PromptInput>
  );
}

describe("PromptInput async send", () => {
  it("keeps the text and says so when onSend rejects", async () => {
    const onSend = vi.fn(() => Promise.reject(new Error("offline")));
    render(<Composer onSend={onSend} />);
    const box = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(box, "Keep me{Enter}");
    expect(onSend).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.getByText(/could not be sent/)).toBeInTheDocument());
    expect(box).toHaveValue("Keep me");
  });

  it("keeps the text when the promise resolves to false, clears it once a send resolves", async () => {
    let resolve!: (v: unknown) => void;
    const onSend = vi.fn().mockReturnValueOnce(Promise.resolve(false)).mockImplementationOnce(() => new Promise((r) => (resolve = r)));
    render(<Composer onSend={onSend} />);
    const box = screen.getByRole("textbox", { name: "Prompt" });
    await userEvent.type(box, "Hello{Enter}");
    const send = screen.getByRole("button", { name: "Send" });
    await waitFor(() => expect(send).not.toHaveAttribute("aria-busy"));
    expect(box).toHaveValue("Hello");
    await userEvent.type(box, "{Enter}");
    expect(onSend).toHaveBeenCalledTimes(2);
    // Pending: the text stays until the send is known to have worked.
    expect(box).toHaveValue("Hello");
    await act(async () => resolve(undefined));
    await waitFor(() => expect(box).toHaveValue(""));
    expect(document.querySelector('[data-slot="prompt-input-send-error"]')).toBeNull();
  });
});

describe("Feedback async submit", () => {
  it("does not thank the person when onSubmit rejects", async () => {
    const onSubmit = vi.fn(() => Promise.reject(new Error("500")));
    render(<Feedback onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: "Bad response" }));
    await userEvent.click(screen.getByRole("button", { name: "Too long" }));
    await userEvent.click(screen.getByRole("button", { name: "Send feedback" }));
    expect(onSubmit).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Feedback could not be sent"));
    expect(screen.queryByText("Thanks, noted.")).toBeNull();
    expect(screen.getByRole("button", { name: "Send feedback" })).toBeInTheDocument();
  });

  it("thanks once an async onSubmit resolves", async () => {
    render(<Feedback onSubmit={() => Promise.resolve()} />);
    await userEvent.click(screen.getByRole("button", { name: "Bad response" }));
    await userEvent.click(screen.getByRole("button", { name: "Too long" }));
    await userEvent.click(screen.getByRole("button", { name: "Send feedback" }));
    await waitFor(() => expect(screen.getByText("Thanks, noted.")).toBeInTheDocument());
  });
});
