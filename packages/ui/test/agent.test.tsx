import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Approval,
  ApprovalActions,
  ApprovalApprove,
  ApprovalDescription,
  ApprovalDetails,
  ApprovalHeader,
  ApprovalReject,
  ApprovalTitle,
  Citation,
  DiffView,
  Elapsed,
  Message,
  MessageContent,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  Step,
  StepList,
  StepTitle,
  StreamingText,
  Thinking,
  ToolCall,
  UsageMeter,
  describeDuration,
  formatDuration,
  formatTimecode,
  parseUnifiedDiff,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

const announcer = () => document.querySelector("[data-kairos-announcer]");

describe("time formatting", () => {
  it("formats timecodes, durations and spoken durations", () => {
    expect(formatTimecode(3900)).toBe("T+00:03.9");
    expect(formatTimecode(3_723_400)).toBe("T+1:02:03.4");
    expect(formatDuration(420)).toBe("0.4 s");
    expect(formatDuration(38_000)).toBe("38 s");
    expect(formatDuration(64_000)).toBe("1 min 04 s");
    expect(describeDuration(64_000)).toBe("1 minute 4 seconds");
    expect(describeDuration(1000)).toBe("1 second");
  });
});

function ApprovalDemo({ onDecision }: { onDecision?: (d: string) => void }) {
  const [status, setStatus] = React.useState<"pending" | "approved" | "rejected">("pending");
  return (
    <Approval
      status={status}
      requestedAt={0}
      decidedAt={8000}
      decidedBy="you"
      onDecision={(d) => {
        onDecision?.(d);
        setStatus(d);
      }}
    >
      <ApprovalHeader />
      <ApprovalTitle>Apply 3 changes to auth.ts?</ApprovalTitle>
      <ApprovalDescription>Tests run after. Nothing is pushed.</ApprovalDescription>
      <ApprovalDetails label="Show changes" openLabel="Hide changes">
        <DiffView file="auth.ts" lines={parseUnifiedDiff("-old\n+new")} />
      </ApprovalDetails>
      <ApprovalActions>
        <ApprovalApprove>Apply changes</ApprovalApprove>
        <ApprovalReject />
      </ApprovalActions>
    </Approval>
  );
}

describe("Approval", () => {
  it("is a named region, announced once, and does not take focus", async () => {
    vi.useFakeTimers();
    render(<main><ApprovalDemo /></main>);
    const region = screen.getByRole("region", { name: "Apply 3 changes to auth.ts?" });
    expect(region).toHaveAttribute("data-status", "pending");
    expect(region).toHaveAccessibleDescription("Tests run after. Nothing is pushed.");
    expect(document.activeElement).toBe(document.body);
    act(() => vi.advanceTimersByTime(100));
    expect(announcer()).toHaveTextContent("Decision needed: Apply 3 changes to auth.ts?");
    vi.useRealTimers();
  });

  it("reveals evidence and records the decision", async () => {
    const onDecision = vi.fn();
    render(<main><ApprovalDemo onDecision={onDecision} /></main>);
    await userEvent.click(screen.getByRole("button", { name: "Show changes" }));
    expect(screen.getByRole("button", { name: "Hide changes" })).toHaveAttribute("aria-expanded", "true");
    expect(await axeViolations(document.body)).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Apply changes" }));
    expect(onDecision).toHaveBeenCalledWith("approved");
    expect(screen.queryByRole("button", { name: "Apply changes" })).toBeNull();
    expect(screen.getByText("Approved by you")).toBeInTheDocument();
    expect(screen.getByText("after 8.0 s")).toBeInTheDocument();
  });
});

describe("ToolCall and StepList", () => {
  it("expose status in text and mark the current step", async () => {
    render(
      <main>
        <ToolCall name="read_file" target="src/auth.ts" status="success" duration={420} output="export const a = 1;" />
        <ToolCall name="run_tests" status="running" startedAt={Date.now()} />
        <StepList>
          <Step status="success"><StepTitle>Read</StepTitle></Step>
          <Step status="running"><StepTitle>Write</StepTitle></Step>
          <Step status="pending"><StepTitle>Test</StepTitle></Step>
        </StepList>
      </main>,
    );
    const trigger = screen.getByRole("button", { name: /^read_file src\/auth\.ts .*, Done$/ });
    await userEvent.click(trigger);
    expect(screen.getByText("export const a = 1;")).toBeInTheDocument();
    expect(screen.getAllByText(/Running$/)[0]).toHaveClass("sr-only");
    const current = screen.getAllByRole("listitem").find((li) => li.getAttribute("aria-current") === "step");
    expect(current).toHaveTextContent("Write");
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

describe("Thinking and StreamingText", () => {
  it("reports duration once done and is busy while streaming", async () => {
    const { rerender } = render(
      <>
        <Thinking active={false} duration={12_400}>Considered the session helper.</Thinking>
        <StreamingText streaming announceOnComplete><p>Partial</p></StreamingText>
      </>,
    );
    expect(screen.getByRole("button", { name: /Thought for 12 s/ })).toBeInTheDocument();
    const stream = document.querySelector("[data-slot=streaming-text]");
    expect(stream).toHaveAttribute("aria-busy", "true");
    vi.useFakeTimers();
    rerender(
      <>
        <Thinking active={false} duration={12_400}>Considered the session helper.</Thinking>
        <StreamingText streaming={false} announceOnComplete><p>Partial answer, complete.</p></StreamingText>
      </>,
    );
    act(() => vi.advanceTimersByTime(100));
    expect(stream).not.toHaveAttribute("aria-busy");
    expect(announcer()).toHaveTextContent("Partial answer, complete.");
    vi.useRealTimers();
  });
});

describe("PromptInput", () => {
  it("sends on Enter, keeps Shift+Enter as a newline, and swaps to Stop", async () => {
    const onSubmit = vi.fn();
    const onStop = vi.fn();
    const { rerender } = render(
      <PromptInput onSubmit={onSubmit} onStop={onStop}>
        <PromptInputTextarea />
        <PromptInputToolbar><PromptInputSubmit /></PromptInputToolbar>
      </PromptInput>,
    );
    const box = screen.getByRole("textbox", { name: "Prompt" });
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    await userEvent.type(box, "Fix the login{Shift>}{Enter}{/Shift}page{Enter}");
    expect(onSubmit).toHaveBeenCalledWith("Fix the login\npage");
    expect(box).toHaveValue("");
    rerender(
      <PromptInput status="streaming" onSubmit={onSubmit} onStop={onStop}>
        <PromptInputTextarea />
        <PromptInputToolbar><PromptInputSubmit /></PromptInputToolbar>
      </PromptInput>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(onStop).toHaveBeenCalledOnce();
  });
});

describe("DiffView", () => {
  it("parses hunks and marks changes without colour", () => {
    const lines = parseUnifiedDiff("@@ -10,2 +10,2 @@\n const a = 1;\n-const b = 2;\n+const b = 3;\n");
    expect(lines.map((l) => [l.type, l.oldNumber, l.newNumber])).toEqual([
      ["context", 10, 10],
      ["remove", 11, undefined],
      ["add", undefined, 11],
    ]);
    const { container } = render(<DiffView file="a.ts" lines={lines} />);
    expect(container.querySelector("del")).toHaveTextContent("Removed: const b = 2;");
    expect(container.querySelector("ins")).toHaveTextContent("Added: const b = 3;");
    expect(screen.getByText("1 line added, 1 removed")).toBeInTheDocument();
  });
});

describe("Citation, UsageMeter, Message, Elapsed", () => {
  it("are labelled for assistive tech", async () => {
    render(
      <main>
        <Message from="user"><MessageContent>Make it accessible.</MessageContent></Message>
        <p>
          Claim
          <Citation index={1} href="https://www.example.com/rfc" title="Session lifetime" />
        </p>
        <UsageMeter label="Context" value={170_000} max={200_000} />
        <Elapsed since={0} until={64_000} />
      </main>,
    );
    expect(screen.getByRole("link", { name: "Source 1: Session lifetime, example.com (opens in a new tab)" })).toBeInTheDocument();
    const meter = screen.getByRole("meter", { name: "Context" });
    expect(meter).toHaveAttribute("aria-valuetext", "170K of 200K, nearly full");
    expect(screen.getByText("1 min 04 s")).toHaveAttribute("aria-label", "1 minute 4 seconds");
    expect(screen.getByRole("article")).toHaveAttribute("data-from", "user");
    expect(await axeViolations(document.body)).toEqual([]);
  });
});
