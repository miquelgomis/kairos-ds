import axe from "axe-core";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Artifact,
  ArtifactActions,
  ArtifactContent,
  ArtifactCopy,
  ArtifactDownload,
  ArtifactHeader,
  ArtifactMeta,
  ArtifactOpen,
  ArtifactTitle,
  ArtifactVersions,
  AuditLog,
  ChangeReview,
  Checkpoint,
  Confidence,
  ErrorRecovery,
  ErrorRecoveryActions,
  ErrorRecoveryAttempts,
  ErrorRecoveryCause,
  ErrorRecoveryHandover,
  ErrorRecoveryHeader,
  ErrorRecoveryRetry,
  ErrorRecoveryRetryWithChanges,
  ErrorRecoveryTitle,
  Handoff,
  Interrupt,
  PermissionDuration,
  PermissionRequest,
  PermissionRequestActions,
  PermissionRequestDescription,
  PermissionRequestHeader,
  PermissionRequestTitle,
  PermissionScope,
  PermissionScopeItem,
  PlanReview,
  RunTimeline,
  TaskQueue,
  TaskQueueItem,
  Terminal,
  WebPreview,
  parseAnsi,
  splitHunks,
  stripAnsi,
  type ChangeDecisions,
  type InterruptStatus,
  type PermissionDecision,
  type PermissionStatus,
  type RunEvent,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

const announcer = () => document.querySelector("[data-kairos-announcer]");

const events: RunEvent[] = [
  { id: "1", kind: "message", label: "Planned the refactor", at: 0 },
  { id: "2", kind: "tool", label: "read_file", target: "src/session.ts", at: 400, duration: 300 },
  { id: "3", kind: "tool", label: "run_tests", at: 1200, duration: 2000, status: "error", detail: "1 failed" },
  { id: "4", kind: "approval", label: "Apply 3 changes?", at: 3400, status: "waiting" },
];

describe("RunTimeline", () => {
  it("scrubs event to event with the keyboard and filters by kind", async () => {
    const onPosition = vi.fn();
    render(<main><RunTimeline events={events} duration={5000} onPositionChange={onPosition} /></main>);
    const slider = screen.getByRole("slider", { name: "Playhead" });
    expect(slider).toHaveAttribute("aria-valuenow", "0");
    slider.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onPosition).toHaveBeenLastCalledWith(400);
    expect(slider.getAttribute("aria-valuetext")).toContain("read_file src/session.ts");
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByText("1 failed")).toBeInTheDocument();
    await userEvent.keyboard("{End}");
    expect(slider).toHaveAttribute("aria-valuenow", "5000");
    await userEvent.keyboard("{Home}");
    expect(slider).toHaveAttribute("aria-valuenow", "0");
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider).toHaveAttribute("aria-valuenow", "1000");

    const tools = screen.getByRole("button", { name: /Tools/ });
    await userEvent.click(tools);
    expect(tools).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText("read_file")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: /Apply 3 changes\?/ }));
    expect(slider).toHaveAttribute("aria-valuenow", "3400");
    expect(await axeViolations(document.body)).toEqual([]);
  });

  it("announces a new decision in a live run", () => {
    vi.useFakeTimers();
    const { rerender } = render(<RunTimeline live events={events.slice(0, 2)} duration={1000} />);
    rerender(<RunTimeline live events={events} duration={4000} />);
    act(() => vi.advanceTimersByTime(100));
    expect(announcer()).toHaveTextContent("Run needs you: Apply 3 changes?");
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuenow", "4000");
    vi.useRealTimers();
  });
});

describe("Terminal", () => {
  it("maps ANSI to severities, folds long output and copies plain text", async () => {
    expect(stripAnsi("\u001b[31mred\u001b[0m")).toBe("red");
    expect(parseAnsi("ok \u001b[1;31mFAIL\u001b[0m").map((s) => [s.text, s.level, s.bold])).toEqual([
      ["ok ", "default", false],
      ["FAIL", "error", true],
    ]);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const output = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join("\n") + "\n\u001b[31m1 failed\u001b[0m";
    render(<main><Terminal command="pnpm test" output={output} exitCode={1} duration={4200} maxLines={5} /></main>);
    expect(screen.getByText("Exit 1")).toBeInTheDocument();
    expect(screen.queryByText("line 1")).toBeNull();
    const toggle = screen.getByRole("button", { name: "Show 16 earlier lines" });
    toggle.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("line 1")).toBeInTheDocument();
    expect(screen.getByText("1 failed")).toHaveClass("text-destructive");
    await userEvent.click(screen.getByRole("button", { name: "Copy output" }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("$ pnpm test\nline 1"));
    expect(writeText.mock.calls[0]![0]).not.toContain("\u001b");
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

describe("TaskQueue", () => {
  it("summarises, labels controls per task and reports progress", async () => {
    const onCancel = vi.fn();
    const onRetry = vi.fn();
    render(
      <main>
        <TaskQueue>
          <TaskQueueItem status="running" title="Index the repository" progress={0.42} onCancel={onCancel} />
          <TaskQueueItem status="error" title="Fetch prices" detail="Timed out" onRetry={onRetry} />
          <TaskQueueItem status="pending" title="Write summary" onCancel={onCancel} />
        </TaskQueue>
      </main>,
    );
    expect(screen.getByText("1 running · 1 queued · 1 failed")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Index the repository progress" })).toHaveAttribute("aria-valuenow", "42");
    screen.getByRole("button", { name: "Retry Fetch prices" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(onRetry).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole("button", { name: "Cancel Write summary" }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

describe("Artifact", () => {
  it("disables actions while generating and switches versions", async () => {
    function Demo({ status }: { status: "generating" | "ready" }) {
      const [v, setV] = React.useState(2);
      return (
        <Artifact status={status} startedAt={Date.now()}>
          <ArtifactHeader>
            <ArtifactTitle>session.ts</ArtifactTitle>
            <ArtifactMeta>TypeScript · 42 lines</ArtifactMeta>
            <ArtifactVersions count={3} value={v} onValueChange={setV} />
            <ArtifactActions>
              <ArtifactCopy value="code" />
              <ArtifactDownload filename="session.ts" data="code" />
              <ArtifactOpen href="https://example.com" />
            </ArtifactActions>
          </ArtifactHeader>
          <ArtifactContent>code v{v}</ArtifactContent>
        </Artifact>
      );
    }
    const { rerender } = render(<main><Demo status="generating" /></main>);
    expect(screen.getByRole("region", { name: "session.ts" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Copy" })).toBeDisabled();
    rerender(<main><Demo status="ready" /></main>);
    expect(screen.getByRole("button", { name: "Copy" })).toBeEnabled();
    screen.getByRole("button", { name: "Next version" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("code v3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next version" })).toBeDisabled();
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

describe("WebPreview", () => {
  it("switches device width with arrow keys and navigates from the address bar", async () => {
    const onNavigate = vi.fn();
    render(<main><WebPreview src="https://example.com/" title="Preview of the shop" onNavigate={onNavigate} /></main>);
    const region = screen.getByRole("region", { name: "Preview of the shop" });
    expect(region).toHaveAttribute("data-state", "loading");
    fireEvent.load(screen.getByTitle("Preview of the shop"));
    expect(region).toHaveAttribute("data-state", "ready");
    const desktop = screen.getByRole("radio", { name: "Desktop" });
    desktop.focus();
    await userEvent.keyboard("{ArrowRight}{Enter}");
    expect(region).toHaveAttribute("data-device", "tablet");
    const address = screen.getByRole("textbox", { name: "Address" });
    await userEvent.clear(address);
    await userEvent.type(address, "https://example.com/cart{Enter}");
    expect(onNavigate).toHaveBeenCalledWith("https://example.com/cart");
    // jsdom cannot host axe inside a frame; check everything around it.
    const result = await axe.run(document.body, { iframes: false, rules: { "color-contrast": { enabled: false }, region: { enabled: false } } });
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});

describe("Checkpoint", () => {
  it("confirms inline, cancels with Escape and restores", async () => {
    const onRestore = vi.fn();
    render(<main><Checkpoint label="Before editing session.ts" at={72_400} consequence="3 later changes are discarded." onRestore={onRestore} /></main>);
    const restore = screen.getByRole("button", { name: "Restore to here" });
    restore.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Restore" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Restore to here" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(await axeViolations(document.body)).toEqual([]);
    await userEvent.keyboard("{Enter}");
    expect(onRestore).toHaveBeenCalledOnce();
    expect(screen.getByText("Restored")).toBeInTheDocument();
  });
});

describe("PermissionRequest", () => {
  function Demo({ onDecision }: { onDecision: (d: PermissionDecision) => void }) {
    const [status, setStatus] = React.useState<PermissionStatus>("pending");
    return (
      <PermissionRequest
        status={status}
        requestedAt={0}
        decidedAt={6000}
        decidedBy="you"
        onDecision={(d) => {
          onDecision(d);
          setStatus(d.allowed ? "allowed" : "denied");
        }}
      >
        <PermissionRequestHeader />
        <PermissionRequestTitle>Read files in ~/projects/shop?</PermissionRequestTitle>
        <PermissionRequestDescription>Read only. Nothing leaves your machine.</PermissionRequestDescription>
        <PermissionScope>
          <PermissionScopeItem label="Folder">~/projects/shop</PermissionScopeItem>
          <PermissionScopeItem label="Access">Read</PermissionScopeItem>
        </PermissionScope>
        <PermissionDuration />
        <PermissionRequestActions />
      </PermissionRequest>
    );
  }

  it("chooses a duration with arrow keys and records the grant", async () => {
    const onDecision = vi.fn();
    render(<main><Demo onDecision={onDecision} /></main>);
    expect(screen.getByRole("region", { name: "Read files in ~/projects/shop?" })).toBeInTheDocument();
    expect(await axeViolations(document.body)).toEqual([]);
    const once = screen.getByRole("radio", { name: "Just this once" });
    once.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "For this session" })).toHaveFocus();
    // Radix checks on arrow-focus via a document flag jsdom does not replay; Space is equivalent.
    await userEvent.keyboard(" ");
    expect(screen.getByRole("radio", { name: "For this session" })).toBeChecked();
    await userEvent.click(screen.getByRole("button", { name: "Allow" }));
    expect(onDecision).toHaveBeenCalledWith({ allowed: true, grant: "session" });
    expect(screen.getByText("Allowed for this session by you")).toBeInTheDocument();
    expect(screen.getByText("after 6.0 s")).toBeInTheDocument();
  });
});

describe("PlanReview", () => {
  const steps = [
    { id: "a", title: "Search three suppliers" },
    { id: "b", title: "Compare prices" },
    { id: "c", title: "Place the order" },
  ];

  it("reorders with the keyboard, edits, removes, adds and approves with origins", async () => {
    const onApprove = vi.fn();
    render(<main><PlanReview steps={steps} onApprove={onApprove} /></main>);
    expect(await axeViolations(document.body)).toEqual([]);
    const handle = screen.getByRole("button", { name: "Move step 1: Search three suppliers" });
    handle.focus();
    await userEvent.keyboard(" {ArrowDown} ");
    let items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items[1]).toHaveTextContent("Search three suppliers");
    expect(screen.getByRole("button", { name: "Move step 2: Search three suppliers" })).toHaveFocus();

    // Escape returns a grabbed step to where it was.
    await userEvent.keyboard(" {ArrowDown}{Escape}");
    items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items[1]).toHaveTextContent("Search three suppliers");

    // Alt+Arrow moves directly.
    await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
    items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Search three suppliers");

    await userEvent.click(screen.getByRole("button", { name: "Edit step 2: Compare prices" }));
    const input = screen.getByRole("textbox", { name: "Edit step 2" });
    await userEvent.clear(input);
    await userEvent.type(input, "Compare prices and delivery dates{Enter}");
    expect(screen.getByRole("button", { name: "Edit step 2: Compare prices and delivery dates" })).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Remove step 3: Place the order" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Add a step" }), "Ask me before paying{Enter}");
    expect(screen.getByText("Your changes: 1 edited · 1 added · 1 removed")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Approve plan" }));
    expect(onApprove.mock.calls[0]![0].map((s: { title: string; origin: string }) => [s.title, s.origin])).toEqual([
      ["Search three suppliers", "agent"],
      ["Compare prices and delivery dates", "edited"],
      ["Ask me before paying", "added"],
    ]);
  });
});

describe("ChangeReview", () => {
  const files = [
    { path: "src/session.ts", diff: "@@ -1,2 +1,2 @@\n-a\n+b\n c\n@@ -10,1 +10,1 @@\n-x\n+y" },
    { path: "src/login.tsx", diff: "@@ -4,1 +4,2 @@\n ctx\n+added", change: "modified" as const },
  ];

  it("splits hunks, decides per hunk with buttons and shortcuts, and applies accepted only", async () => {
    expect(splitHunks("f", files[0]!.diff).map((h) => [h.key, h.header, h.added, h.removed])).toEqual([
      ["f#0", "-1,2 +1,2", 1, 1],
      ["f#1", "-10,1 +10,1", 1, 1],
    ]);
    const onApply = vi.fn();
    render(<main><ChangeReview files={files} onApply={onApply} /></main>);
    expect(screen.getByRole("button", { name: "Apply 0 of 3 changes" })).toBeDisabled();
    const first = screen.getByRole("group", { name: "Change 1 of 2, -1,2 +1,2" });
    const accept = within(first).getByRole("button", { name: "Accept" });
    await userEvent.click(accept);
    expect(accept).toHaveAttribute("aria-pressed", "true");
    const second = screen.getByRole("group", { name: "Change 2 of 2, -10,1 +10,1" });
    within(second).getByRole("button", { name: "Accept" }).focus();
    await userEvent.keyboard("r");
    expect(second).toHaveAttribute("data-decision", "rejected");
    await userEvent.click(screen.getByRole("button", { name: /src\/login\.tsx/ }));
    expect(screen.getByRole("group", { name: "Change 1 of 1, -4,1 +4,2" })).toBeInTheDocument();
    expect(await axeViolations(document.body)).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Apply 1 of 3 changes" }));
    const decisions: ChangeDecisions = onApply.mock.calls[0]![0];
    expect(decisions).toEqual({ "src/session.ts#0": "accepted", "src/session.ts#1": "rejected" });
    await userEvent.click(screen.getByRole("button", { name: "Accept all" }));
    expect(screen.getByRole("button", { name: "Apply all 3 changes" })).toBeEnabled();
  });
});

describe("ErrorRecovery", () => {
  it("lists attempts, offers retry with an instruction and returns focus on Escape", async () => {
    const onSubmit = vi.fn();
    const onRetry = vi.fn();
    render(
      <main>
        <ErrorRecovery>
          <ErrorRecoveryHeader />
          <ErrorRecoveryTitle>The payment page did not load</ErrorRecoveryTitle>
          <ErrorRecoveryCause error="ETIMEDOUT shop.example.com:443">The store timed out three times.</ErrorRecoveryCause>
          <ErrorRecoveryAttempts attempts={[{ label: "Reloaded the page", duration: 30_000 }, { label: "Waited and retried", duration: 60_000 }]} />
          <ErrorRecoveryActions>
            <ErrorRecoveryRetry onClick={onRetry} />
            <ErrorRecoveryRetryWithChanges onSubmit={onSubmit} />
            <ErrorRecoveryHandover />
          </ErrorRecoveryActions>
        </ErrorRecovery>
      </main>,
    );
    const region = screen.getByRole("region", { name: "The payment page did not load" });
    expect(region).toHaveAccessibleDescription(/timed out three times/);
    expect(screen.getByText("Already tried · 2")).toBeInTheDocument();
    expect(await axeViolations(document.body)).toEqual([]);
    const differently = screen.getByRole("button", { name: "Try differently" });
    differently.focus();
    await userEvent.keyboard("{Enter}");
    const field = screen.getByRole("textbox", { name: "What should the agent do differently?" });
    expect(field).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Try differently" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("Use the other store{Enter}");
    expect(onSubmit).toHaveBeenCalledWith("Use the other store");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe("Confidence", () => {
  it("states a level in words and shows a number only with its basis", async () => {
    render(
      <main>
        <Confidence level="low" reason="Only one source mentions this price." />
        <Confidence level="high" variant="block" reason="Three sources agree." calibrated={{ probability: 0.91, basis: "on 1,204 past answers" }} />
      </main>,
    );
    expect(screen.getByText("Low confidence")).toBeInTheDocument();
    expect(screen.getByText(/calibrated on 1,204 past answers/)).toBeInTheDocument();
    expect(screen.getByText("91%")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-slot=confidence-meter]")[0]).toHaveAttribute("aria-hidden", "true");
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

describe("Interrupt", () => {
  function Demo({ onStop, onPause }: { onStop: () => void; onPause?: () => void }) {
    const [status, setStatus] = React.useState<InterruptStatus>("running");
    return (
      <>
        <input aria-label="Elsewhere" />
        <Interrupt
          status={status}
          activity="Comparing offers"
          startedAt={Date.now()}
          onStop={() => {
            onStop();
            setStatus("stopped");
          }}
          onPause={() => {
            onPause?.();
            setStatus("paused");
          }}
          onResume={() => setStatus("running")}
          onSteer={() => {}}
        />
      </>
    );
  }

  it("stops on Escape from anywhere, but not while steering or typing elsewhere", async () => {
    const onStop = vi.fn();
    render(<main><Demo onStop={onStop} /></main>);
    expect(await axeViolations(document.body)).toEqual([]);
    expect(screen.getByRole("button", { name: /Stop/ })).toHaveAttribute("aria-keyshortcuts", "Escape");
    screen.getByRole("textbox", { name: "Elsewhere" }).focus();
    await userEvent.keyboard("{Escape}");
    expect(onStop).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Steer" }));
    expect(screen.getByRole("textbox", { name: "Tell the agent what to change" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(onStop).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Steer" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: /Pause/ }));
    expect(screen.getByText("Paused, waiting for you")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Resume/ }));
    (document.activeElement as HTMLElement).blur();
    await userEvent.keyboard("{Escape}");
    expect(onStop).toHaveBeenCalledOnce();
    expect(screen.getByText("Stopped")).toBeInTheDocument();
  });
});

describe("Handoff", () => {
  it("shows who is in control and hands it over", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    function Demo() {
      const [state, setState] = React.useState<"agent" | "requested" | "human">("requested");
      return <Handoff state={state} agentName="Shopper" reason="The store needs you to sign in." onTakeOver={() => setState("human")} onGiveBack={() => setState("agent")} />;
    }
    render(<main><Demo /></main>);
    act(() => vi.advanceTimersByTime(100));
    expect(announcer()).toHaveTextContent("Shopper asks you to take over: The store needs you to sign in.");
    vi.useRealTimers();
    expect(await axeViolations(document.body)).toEqual([]);
    screen.getByRole("button", { name: "Take over" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("You are in control")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Give back to agent" }));
    expect(screen.getByText("Shopper is in control")).toBeInTheDocument();
  });
});

describe("AuditLog", () => {
  it("is a table, newest first, filterable by actor and text", async () => {
    render(
      <main>
        <AuditLog
          entries={[
            { id: "1", at: 1000, actor: { name: "shopper", type: "agent" }, action: "Requested permission", target: "spend €240", outcome: "done" },
            { id: "2", at: 2000, actor: { name: "Ana", type: "human" }, action: "Allowed purchase", target: "order 1182", outcome: "allowed" },
            { id: "3", at: 3000, actor: { name: "shopper", type: "agent" }, action: "Placed order", target: "order 1182", outcome: "done" },
          ]}
        />
      </main>,
    );
    const table = screen.getByRole("table", { name: "Audit log" });
    let rows = within(table).getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("Placed order");
    expect(await axeViolations(document.body)).toEqual([]);
    const people = screen.getByRole("button", { name: "People" });
    people.focus();
    await userEvent.keyboard("{Enter}");
    rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(1);
    expect(screen.getByText("1 of 3 entries · append-only")).toBeInTheDocument();
    await userEvent.click(people);
    await userEvent.type(screen.getByRole("searchbox", { name: "Filter entries" }), "permission");
    rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent("Requested permission");
  });
});
