import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  HumanCall,
  HumanCallActions,
  HumanCallMessage,
  HumanCallOptions,
  HumanCallRecipient,
  HumanCallStatus,
  describeHumanCall,
  fromCallHuman,
  maskPhone,
  redactConfidential,
  splitConfidential,
  type CallHumanCall,
  type CallHumanCallRequest,
  type HumanCallStatus as Status,
} from "../src/index.ts";
import {
  HumanCallComposer,
  isE164,
  optionIds,
  spokenLength,
  wrapConfidential,
} from "../src/dnd.ts";
import { axeViolations } from "./axe.ts";

const announcer = () => document.querySelector("[data-kairos-announcer]");

const request: CallHumanCallRequest = {
  to: "+34600111412",
  message: "Hi Marta, the office order from Paperline is €212.40. Should I place it?",
  options: [
    { id: "approve", label: "Approve", reply: "Thanks, I'll place it now." },
    { id: "decline", label: "Decline", reply: "Understood, I won't order it." },
    {
      label: "Something else",
      options: [
        { id: "smaller", label: "Order half" },
        { id: "later", label: "Ask me tomorrow" },
      ],
    },
  ],
};

const statusLine = (container: HTMLElement) => container.querySelector("[data-slot=human-call-status]")!;

describe("HumanCall", () => {
  const cases: [Partial<React.ComponentProps<typeof HumanCall>> & { status: Status }, string][] = [
    [{ status: "queued" }, "Queued"],
    [{ status: "in_progress", phase: "ringing", startedAt: Date.now() - 12_000 }, "Ringing… 12 s"],
    [{ status: "in_progress", phase: "connected", connectedAt: Date.now() - 24_000 }, "On the call·0:24"],
    [{ status: "in_progress" }, "Calling…"],
    [{ status: "answered", optionId: "approve", optionLabel: "Approve", answerMethod: "keypad" }, "Answered by keypad: Approve"],
    [{ status: "answered", optionId: null, optionLabel: null }, "Picked up without choosing an option"],
    [{ status: "not_answered", maxAttempts: 3 }, "No answer after 3 attempts"],
    [{ status: "not_answered", maxAttempts: 3, nextRetryAt: Date.now() + 4 * 60_000 - 500 }, "No answer after 3 attempts·next try in 4 min"],
    [{ status: "queued", attempt: 2, maxAttempts: 3, nextRetryAt: Date.now() + 40_000 }, "No answer yet·next try in 40 s·Attempt 2 of 3"],
    [{ status: "failed", error: "invalid number" }, "Failed: invalid number"],
    [{ status: "canceled" }, "Canceled"],
  ];

  it.each(cases)("renders the status line for %o", (props, text) => {
    const { container } = render(<HumanCall to="+34600111412" recipientName="Marta Ruiz" {...props} />);
    expect(statusLine(container).textContent).toBe(text);
    expect(container.querySelector("[data-slot=human-call]")).toHaveAttribute("data-status", props.status);
  });

  it("ends a one-way notification at Delivered", () => {
    const { container } = render(<HumanCall variant="notification" status="answered" message="Your code is [[482913]]." to="+34600111412" />);
    expect(statusLine(container).textContent).toBe("Delivered");
    expect(container.querySelector("[data-slot=human-call-options]")).toBeNull();
  });

  it("never renders a confidential value, only the placeholder", () => {
    const { container } = render(
      <HumanCall
        status="answered"
        message="Your door code is [[482913]]. Again, [[482913]]."
        options={[{ id: "ok", label: "Got it", reply: "The spare key PIN is [[7731]]." }]}
        optionId="ok"
        optionLabel="Got it"
        to="+34600111412"
      />,
    );
    expect(container.textContent).not.toContain("482913");
    expect(container.textContent).not.toContain("7731");
    expect(container.innerHTML).not.toContain("482913");
    expect(container.querySelectorAll("[data-slot=human-call-secret]")).toHaveLength(3);
    expect(screen.getAllByText("confidential value, spoken but not stored")).toHaveLength(3);
    expect(screen.getAllByText("hidden value")[0]).toHaveAttribute("aria-hidden", "true");
  });

  it("shows the menu as keys, marks the chosen option and indents submenus", () => {
    const { container } = render(
      <HumanCall {...fromCallHuman({ id: "c", status: "answered", option_id: "later", option_label: "Ask me tomorrow", answer_method: "voice", answer_transcript: "tomorrow please" }, request)} />,
    );
    const menu = container.querySelector("[data-slot=human-call-menu]")!;
    const top = within(menu as HTMLElement).getAllByRole("listitem").filter((li) => li.parentElement === menu);
    expect(top.map((li) => li.querySelector("kbd")?.textContent)).toEqual(["1", "2", "3"]);
    expect(top[0]!.querySelector(".text-label")).toHaveTextContent("Key 1: Approve");
    const chosen = container.querySelector("[data-chosen]")!;
    expect(chosen).toHaveTextContent("Ask me tomorrow");
    expect(chosen).toHaveTextContent("Chosen");
    expect(chosen.closest("[data-slot=human-call-submenu]")).not.toBeNull();
    expect(container.querySelector("[data-on-path]")).toHaveTextContent("Something else");
    expect(screen.getByText("Back to the first menu")).toBeInTheDocument();
  });

  it("masks the number and names the country", () => {
    expect(maskPhone("+34600111412")).toBe("+34 ••• ••• 412");
    expect(maskPhone("+351912345678")).toBe("+351 ••• ••• 678");
    render(<HumanCall status="queued" to="+34600111412" recipientName="Marta Ruiz" />);
    const heading = screen.getByRole("heading", { name: "Marta Ruiz, phone number ending in 4 1 2" });
    expect(heading).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Marta Ruiz/ })).toBeInTheDocument();
    expect(screen.getByText("Spain")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("600111");
  });

  it("offers Cancel while live and Call again after no answer", async () => {
    const cancel = vi.fn();
    const retry = vi.fn();
    const { rerender } = render(<HumanCall status="in_progress" onCancel={cancel} onRetry={retry} />);
    expect(screen.queryByRole("button", { name: /Call again/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Cancel call" }));
    expect(cancel).toHaveBeenCalledOnce();
    rerender(<HumanCall status="not_answered" onCancel={cancel} onRetry={retry} />);
    expect(screen.queryByRole("button", { name: "Cancel call" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Call again" }));
    rerender(<HumanCall status="failed" onCancel={cancel} onRetry={retry} />);
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    rerender(<HumanCall status="answered" onCancel={cancel} onRetry={retry} />);
    expect(document.querySelector("[data-slot=human-call-actions]")).toBeNull();
    expect(retry).toHaveBeenCalledOnce();
  });

  it("announces status changes without moving focus", () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { rerender } = render(
      <>
        <button type="button">Elsewhere</button>
        <HumanCall status="queued" recipientName="Marta Ruiz" options={request.options} />
      </>,
    );
    screen.getByRole("button", { name: "Elsewhere" }).focus();
    rerender(
      <>
        <button type="button">Elsewhere</button>
        <HumanCall status="answered" recipientName="Marta Ruiz" options={request.options} optionId="approve" optionLabel="Approve" answerMethod="voice" />
      </>,
    );
    act(() => vi.advanceTimersByTime(100));
    expect(announcer()).toHaveTextContent("Call to Marta Ruiz: Answered by voice: Approve");
    expect(document.activeElement).toHaveTextContent("Elsewhere");
    vi.useRealTimers();
  });

  it("toggles the voice transcript", async () => {
    render(<HumanCall status="answered" optionId="approve" optionLabel="Approve" answerMethod="voice" transcript="yes, go ahead" options={request.options} />);
    expect(screen.queryByText("“yes, go ahead”")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Show what they said" }));
    expect(screen.getByText("“yes, go ahead”")).toBeInTheDocument();
  });

  it("composes from parts", () => {
    render(
      <HumanCall status="in_progress" phase="connected" options={request.options}>
        <HumanCallRecipient name="Marta Ruiz" phone="+34600111412" />
        <HumanCallStatus />
        <HumanCallMessage>{"Code [[99]] ready"}</HumanCallMessage>
        <HumanCallOptions showReplies={false} />
        <HumanCallActions />
      </HumanCall>,
    );
    expect(screen.getByRole("heading", { name: /Marta Ruiz/ })).toBeInTheDocument();
    expect(screen.queryByText("Thanks, I'll place it now.")).toBeNull();
    expect(document.body.textContent).not.toContain("99");
  });

  it("is axe-clean in every status", async () => {
    const { rerender } = render(<main><HumanCall {...fromCallHuman({ id: "call_1", status: "queued", option_id: null, option_label: null, answer_method: null, answer_transcript: null }, request)} recipientName="Marta Ruiz" onCancel={() => {}} /></main>);
    expect(await axeViolations(document.body)).toEqual([]);
    rerender(<main><HumanCall {...fromCallHuman({ id: "call_1", status: "answered", option_id: "approve", option_label: "Approve", answer_method: "voice", answer_transcript: "yes, go ahead" }, request)} recipientName="Marta Ruiz" /></main>);
    expect(await axeViolations(document.body)).toEqual([]);
    rerender(<main><HumanCall {...fromCallHuman({ id: "call_1", status: "not_answered", option_id: null, option_label: null, answer_method: null, answer_transcript: null }, request)} onRetry={() => {}} /></main>);
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

describe("CallHuman adapter and helpers", () => {
  const result: CallHumanCall = {
    id: "call_x9f2k",
    status: "answered",
    option_id: "approve",
    option_label: "Approve",
    answer_method: "voice",
    answer_transcript: "yes, go ahead",
    metadata: { order: "PO-2291" },
  };

  it("maps a result and its request to HumanCall props", () => {
    expect(fromCallHuman(result)).toEqual({
      status: "answered",
      callId: "call_x9f2k",
      optionId: "approve",
      optionLabel: "Approve",
      answerMethod: "voice",
      transcript: "yes, go ahead",
    });
    const mapped = fromCallHuman(result, request);
    expect(mapped).toMatchObject({ variant: "question", to: request.to, message: request.message, options: request.options, maxAttempts: 3 });
    expect(fromCallHuman({ ...result, status: "answered", option_id: null, option_label: null }, { to: "+34600111412", message: "Code [[1]]" })).toMatchObject({
      variant: "notification",
      maxAttempts: 1,
    });
    expect(describeHumanCall(mapped)).toBe("Answered by voice: Approve");
  });

  it("splits and redacts [[…]]", () => {
    expect(splitConfidential("Code [[4 8 2 9]], again [[4 8 2 9]].")).toEqual([
      { type: "text", value: "Code " },
      { type: "confidential", value: "4 8 2 9" },
      { type: "text", value: ", again " },
      { type: "confidential", value: "4 8 2 9" },
      { type: "text", value: "." },
    ]);
    expect(redactConfidential("PIN [[7731]]")).toBe("PIN [[REDACTED]]");
  });

  it("validates E.164", () => {
    expect(isE164("+34600111222")).toBe(true);
    expect(isE164("+34 600 11 12 22")).toBe(true);
    expect(isE164("+1 (415) 555-2671")).toBe(true);
    expect(isE164("600111222")).toBe(false);
    expect(isE164("+0600111222")).toBe(false);
    expect(isE164("+3460011122233344")).toBe(false);
    expect(isE164("+34abc")).toBe(false);
  });

  it("wraps a selection in [[…]]", () => {
    const text = "Your code is 482913 today";
    expect(wrapConfidential(text, 13, 19)).toEqual({ text: "Your code is [[482913]] today", start: 15, end: 21 });
    // surrounding spaces stay outside the marker
    expect(wrapConfidential(text, 12, 20).text).toBe("Your code is [[482913]] today");
    // nothing selected: an empty marker with the caret inside
    expect(wrapConfidential("Code ", 5, 5)).toEqual({ text: "Code [[]]", start: 7, end: 7 });
    expect(spokenLength("Code [[1234]]", "OK")).toBe(11);
    expect(optionIds(["Approve", "Approve", "Ça va", ""])).toEqual(["approve", "approve_2", "ca_va", "option_4"]);
  });
});

describe("HumanCallComposer", () => {
  it("returns a CallHuman-shaped payload", async () => {
    const submit = vi.fn();
    render(<HumanCallComposer onSubmit={submit} metadata={{ order: "PO-2291" }} />);
    await userEvent.type(screen.getByRole("textbox", { name: "Phone number" }), "+34 600 111 412");
    await userEvent.type(screen.getByRole("textbox", { name: "What they hear" }), "Place the €212.40 order?");
    await userEvent.type(screen.getByRole("textbox", { name: "Key 1 label" }), "Approve");
    await userEvent.type(screen.getByRole("textbox", { name: "Key 1 reply, optional" }), "Placing it now.");
    await userEvent.type(screen.getByRole("textbox", { name: "Key 2 label" }), "Decline");
    await userEvent.click(screen.getByRole("radio", { name: "Keypad or voice" }));
    await userEvent.click(screen.getByRole("button", { name: "Place call" }));
    expect(submit).toHaveBeenCalledWith({
      to: "+34600111412",
      message: "Place the €212.40 order?",
      options: [
        { id: "approve", label: "Approve", reply: "Placing it now." },
        { id: "decline", label: "Decline" },
      ],
      answer_mode: "keypad_voice",
      language: "en",
      retries: 2,
      retry_delay_seconds: 300,
      metadata: { order: "PO-2291" },
    });
  });

  it("sends a one-way message without options", async () => {
    const submit = vi.fn();
    render(<HumanCallComposer onSubmit={submit} defaultValue={{ to: "+34600111412", message: "Your code is [[482913]]." }} />);
    expect(screen.getByRole("switch", { name: /Just notify/ })).toBeChecked();
    await userEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(submit).toHaveBeenCalledWith({ to: "+34600111412", message: "Your code is [[482913]].", language: "en", retries: 0, retry_delay_seconds: 300 });
  });

  it("validates the number and blocks submit", async () => {
    const submit = vi.fn();
    render(<HumanCallComposer onSubmit={submit} />);
    const phone = screen.getByRole("textbox", { name: "Phone number" });
    await userEvent.type(phone, "600111222");
    await userEvent.tab();
    expect(phone).toHaveAttribute("aria-invalid", "true");
    expect(phone).toHaveAccessibleDescription(/international format/);
    await userEvent.click(screen.getByRole("button", { name: "Place call" }));
    expect(submit).not.toHaveBeenCalled();
    expect(phone).toHaveFocus();
  });

  it("marks the selected text as confidential", async () => {
    render(<HumanCallComposer onSubmit={() => {}} />);
    const message = screen.getByRole("textbox", { name: "What they hear" }) as HTMLTextAreaElement;
    await userEvent.type(message, "Your code is 482913.");
    message.setSelectionRange(13, 19);
    fireEvent.click(screen.getByRole("button", { name: "Mark as confidential" }));
    expect(message.value).toBe("Your code is [[482913]].");
    expect(screen.getByText("20 characters")).toBeInTheDocument();
  });

  it("adds, removes and caps options at 9", async () => {
    render(<HumanCallComposer onSubmit={() => {}} />);
    const add = screen.getByRole("button", { name: "Add option" });
    for (let i = 0; i < 7; i++) await userEvent.click(add);
    expect(screen.getByRole("textbox", { name: "Key 9 label" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "9 options is the most" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Remove key 9" }));
    expect(screen.queryByRole("textbox", { name: "Key 9 label" })).toBeNull();
  });

  it("is axe-clean", async () => {
    render(<main><HumanCallComposer onSubmit={() => {}} /></main>);
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

describe("lib/callhuman", () => {
  it("is a server-safe module that the components re-export unchanged", async () => {
    const lib = await import("../src/lib/callhuman.ts");
    const call = await import("../src/components/human-call.tsx");
    const composer = await import("../src/components/human-call-composer.tsx");
    for (const name of ["fromCallHuman", "redactConfidential", "splitConfidential", "maskPhone", "phoneCountry", "describeHumanCall"] as const) {
      expect(call[name]).toBe(lib[name]);
    }
    for (const name of ["isE164", "wrapConfidential", "normalizePhone", "spokenLength", "optionIds", "callHumanLanguages"] as const) {
      expect(composer[name]).toBe(lib[name]);
    }
    const { readFile } = await import("node:fs/promises");
    const { join } = await import("node:path");
    const source = await readFile(join(process.cwd(), "src/lib/callhuman.ts"), "utf8");
    expect(source).not.toMatch(/^["']use client["']/m);
    expect(source).not.toMatch(/from "react"/);
  });
});
