"use client";

import {
  Artifact,
  ArtifactActions,
  ArtifactContent,
  ArtifactCopy,
  ArtifactDownload,
  ArtifactFooter,
  ArtifactHeader,
  ArtifactIcon,
  ArtifactMeta,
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
  ToolCall,
  WebPreview,
  type AuditEntry,
  type ErrorRecoveryStatus,
  type HandoffState,
  type InterruptStatus,
  type PermissionStatus,
  type PlanReviewStatus,
  type RunEvent,
} from "@kairos-ds/ui";
import { FileText, Globe } from "lucide-react";
import { useRef, useState, type ComponentType } from "react";
import { useReplay } from "./use-replay";

/* ------------------------------------------------------------------ */
/* Run timeline: a coding agent refactoring session handling           */
/* ------------------------------------------------------------------ */

const refactorRun: RunEvent[] = [
  { id: "m1", kind: "message", label: "Plan: move cookie parsing into one helper", at: 0, duration: 900 },
  { id: "t1", kind: "tool", label: "list_files", target: "src/", at: 1000, duration: 240, detail: <code className="font-mono text-code">auth.ts · session.ts · routes/login.tsx · routes/account.tsx</code> },
  { id: "t2", kind: "tool", label: "read_file", target: "src/session.ts", at: 1350, duration: 310 },
  { id: "t3", kind: "tool", label: "grep", target: "\"getSession(\"", at: 1750, duration: 520, detail: "2 call sites: login.tsx:14, account.tsx:9" },
  { id: "th", kind: "thinking", label: "Considered keeping the old parser for tests", at: 2350, duration: 1400 },
  { id: "c1", kind: "checkpoint", label: "Checkpoint before edits", at: 3800 },
  { id: "t4", kind: "tool", label: "edit_file", target: "src/session.ts", at: 3900, duration: 700 },
  { id: "t5", kind: "tool", label: "edit_file", target: "src/routes/login.tsx", at: 4700, duration: 450 },
  { id: "t6", kind: "tool", label: "run_tests", target: "auth", at: 5300, duration: 2100, status: "error", detail: "1 failed: login › redirects after sign-in. Expected 302, received 200." },
  { id: "e1", kind: "error", label: "Test failure in login.test.ts", at: 7400 },
  { id: "t7", kind: "tool", label: "edit_file", target: "src/routes/login.test.ts", at: 7700, duration: 500 },
  { id: "t8", kind: "tool", label: "run_tests", target: "auth", at: 8300, duration: 1600 },
  { id: "a1", kind: "approval", label: "Commit 4 changed files?", at: 10_000, status: "waiting", detail: "Waiting for you. Nothing is committed or pushed until you answer." },
];

function RunTimelineDemo() {
  const length = 11_000;
  const { t, done } = useReplay(length);
  const events = refactorRun
    .filter((e) => e.at <= t)
    .map((e) => (e.duration !== undefined && e.at + e.duration > t ? { ...e, duration: undefined, status: "running" as const, detail: undefined } : e));
  return <RunTimeline className="w-full max-w-3xl" title="Refactor session handling" live={!done} events={events} duration={Math.max(t, 1)} />;
}

/* ------------------------------------------------------------------ */
/* Terminal                                                             */
/* ------------------------------------------------------------------ */

const testLog = [
  "\u001b[2m> shop@2.4.0 test /repo\u001b[0m",
  "\u001b[2m> vitest run auth\u001b[0m",
  "",
  " \u001b[32m✓\u001b[0m src/session.test.ts (6 tests) 41ms",
  " \u001b[32m✓\u001b[0m src/cookies.test.ts (4 tests) 12ms",
  " \u001b[33m⚠\u001b[0m src/routes/account.test.ts uses a deprecated mock",
  " \u001b[31m×\u001b[0m src/routes/login.test.ts > redirects after sign-in",
  "   \u001b[31mAssertionError: expected 200 to be 302\u001b[0m",
  "     at login.test.ts:28:22",
  "",
  " \u001b[1mTest Files\u001b[0m  \u001b[31m1 failed\u001b[0m | \u001b[32m2 passed\u001b[0m (3)",
  " \u001b[1m     Tests\u001b[0m  \u001b[31m1 failed\u001b[0m | \u001b[32m10 passed\u001b[0m (11)",
];

function TerminalDemo() {
  const length = 4200;
  const { t, done } = useReplay(length);
  const start = useRef(Date.now());
  const shown = done ? testLog : testLog.slice(0, Math.floor((t / length) * testLog.length));
  return (
    <Terminal
      className="w-full max-w-2xl"
      cwd="~/shop"
      command="pnpm test auth"
      output={shown.join("\n")}
      exitCode={done ? 1 : undefined}
      startedAt={start.current}
      duration={length}
      maxLines={8}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Task queue: a research agent working in the background               */
/* ------------------------------------------------------------------ */

function TaskQueueDemo() {
  const { t } = useReplay(6000);
  const started = useRef(Date.now());
  const [cancelled, setCancelled] = useState<string[]>([]);
  const [retried, setRetried] = useState(false);
  const crawl = Math.min(t / 5200, 1);
  return (
    <TaskQueue className="w-full max-w-xl" title="Research: EU heat-pump subsidies">
      <TaskQueueItem
        status={cancelled.includes("crawl") ? "cancelled" : crawl >= 1 ? "success" : "running"}
        title="Read 27 national agency pages"
        icon={crawl >= 1 || cancelled.includes("crawl") ? undefined : <Globe strokeWidth={1.75} />}
        detail={crawl >= 1 ? "27 of 27 pages" : `${Math.floor(crawl * 27)} of 27 pages`}
        progress={crawl}
        duration={5200}
        onCancel={() => setCancelled((c) => [...c, "crawl"])}
        onRetry={() => setCancelled((c) => c.filter((x) => x !== "crawl"))}
      />
      <TaskQueueItem
        status={t < 2600 ? "running" : retried ? "running" : "error"}
        title="Download the 2025 budget PDF"
        detail={t < 2600 ? "bmwk.de" : retried ? "Retrying through the mirror" : "403 from bmwk.de after 3 tries"}
        startedAt={started.current}
        duration={2600}
        onRetry={() => setRetried(true)}
        onCancel={() => setRetried(false)}
      />
      <TaskQueueItem status={t > 4400 ? "waiting" : "pending"} title="Choose which countries to compare" detail={t > 4400 ? "12 qualify; the brief has room for 5" : "After the crawl"} />
      <TaskQueueItem status="pending" title="Draft the comparison table" onCancel={() => {}} />
    </TaskQueue>
  );
}

/* ------------------------------------------------------------------ */
/* Artifact: a research brief, generated then revised                   */
/* ------------------------------------------------------------------ */

const briefVersions = [
  "Heat-pump subsidies in five EU countries.\n\nGermany pays the most per install (up to 70%), but only for owner-occupied homes.",
  "Heat-pump subsidies in five EU countries, 2025.\n\nGermany pays the most per install (up to 70% of €30,000), but only for owner-occupied homes. France caps grants by household income; Italy's 65% tax credit ends in December.",
];

function ArtifactDemo() {
  const { t, done } = useReplay(3000);
  const started = useRef(Date.now());
  const [version, setVersion] = useState(2);
  const text = briefVersions[version - 1] ?? "";
  return (
    <Artifact className="w-full max-w-xl" status={done ? "ready" : "generating"} startedAt={started.current}>
      <ArtifactHeader>
        <ArtifactIcon>
          <FileText strokeWidth={1.75} />
        </ArtifactIcon>
        <div className="grid min-w-0">
          <ArtifactTitle>subsidy-brief.md</ArtifactTitle>
          <ArtifactMeta>Markdown · {text.length} characters</ArtifactMeta>
        </div>
        <ArtifactActions>
          {done ? <ArtifactVersions count={2} value={version} onValueChange={setVersion} /> : null}
          <ArtifactCopy value={text} />
          <ArtifactDownload filename="subsidy-brief.md" data={text} type="text/markdown" />
        </ArtifactActions>
      </ArtifactHeader>
      <ArtifactContent className="whitespace-pre-line">
        {done ? text : text.slice(0, Math.floor((t / 3000) * text.length))}
      </ArtifactContent>
      <ArtifactFooter>From 27 sources · revised after you asked for amounts</ArtifactFooter>
    </Artifact>
  );
}

/* ------------------------------------------------------------------ */
/* Web preview                                                          */
/* ------------------------------------------------------------------ */

function WebPreviewDemo() {
  const [src, setSrc] = useState("https://example.com/");
  return <WebPreview className="w-full max-w-3xl" src={src} onNavigate={setSrc} title="Preview of the generated landing page" height={360} />;
}

/* ------------------------------------------------------------------ */
/* Checkpoint                                                           */
/* ------------------------------------------------------------------ */

function CheckpointDemo() {
  return (
    <div className="grid w-full max-w-xl grid-cols-[minmax(0,1fr)] gap-0.5">
      <ToolCall name="read_file" target="src/session.ts" status="success" duration={310} />
      <Checkpoint
        label="Before editing session.ts"
        at={3800}
        consequence="Undoes 3 file edits and 1 test run made after this point. Your own edits are kept."
        onRestore={() => new Promise((resolve) => setTimeout(resolve, 1200))}
      />
      <ToolCall name="edit_file" target="src/session.ts" status="success" duration={700} />
      <ToolCall name="edit_file" target="src/routes/login.tsx" status="success" duration={450} />
      <ToolCall name="run_tests" target="auth" status="error" duration={2100} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Permission request: a purchasing agent asks to spend money           */
/* ------------------------------------------------------------------ */

function PermissionRequestDemo() {
  const { done } = useReplay(1200);
  const [status, setStatus] = useState<PermissionStatus>("pending");
  const [decidedAt, setDecidedAt] = useState<number>();
  const requestedAt = useRef(Date.now() + 1200);
  if (!done) {
    return (
      <div className="grid w-full max-w-xl grid-cols-[minmax(0,1fr)] gap-0.5">
        <ToolCall name="compare_offers" target="3 suppliers" status="success" duration={2400} />
        <ToolCall name="add_to_cart" target="officesupply.example" status="running" startedAt={Date.now()} />
      </div>
    );
  }
  return (
    <div className="grid w-full max-w-xl grid-cols-[minmax(0,1fr)] gap-0.5">
      <ToolCall name="compare_offers" target="3 suppliers" status="success" duration={2400} />
      <ToolCall name="add_to_cart" target="officesupply.example" status="success" duration={900} />
      <PermissionRequest
        className="mt-3"
        status={status}
        grants={["once"]}
        requestedAt={requestedAt.current}
        decidedAt={decidedAt}
        decidedBy="you"
        onDecision={(d) => {
          setDecidedAt(Date.now());
          setStatus(d.allowed ? "allowed" : "denied");
        }}
      >
        <PermissionRequestHeader />
        <PermissionRequestTitle>Spend €212.40 at Office Supply Co.?</PermissionRequestTitle>
        <PermissionRequestDescription>
          Cheapest of three quotes with delivery by Friday. If you decline, the cart is kept and nothing is charged.
        </PermissionRequestDescription>
        <PermissionScope>
          <PermissionScopeItem label="Items">40 × A4 paper reams, 12 × toner cartridges</PermissionScopeItem>
          <PermissionScopeItem label="Total">€212.40 incl. VAT and delivery</PermissionScopeItem>
          <PermissionScopeItem label="Card">Company Visa •••• 4412</PermissionScopeItem>
          <PermissionScopeItem label="Limit">One charge, this order only</PermissionScopeItem>
        </PermissionScope>
        <PermissionDuration />
        <PermissionRequestActions allowLabel="Pay €212.40" denyLabel="Not now" />
      </PermissionRequest>
    </div>
  );
}

/** A second request: a coding agent asking for network access, where a duration choice makes sense. */
function NetworkPermissionDemo() {
  const [status, setStatus] = useState<PermissionStatus>("pending");
  const [decidedAt, setDecidedAt] = useState<number>();
  const requestedAt = useRef(Date.now());
  return (
    <PermissionRequest
      className="w-full max-w-xl"
      status={status}
      requestedAt={requestedAt.current}
      decidedBy="you"
      decidedAt={decidedAt}
      onDecision={(d) => {
        setDecidedAt(Date.now());
        setStatus(d.allowed ? "allowed" : "denied");
      }}
    >
      <PermissionRequestHeader />
      <PermissionRequestTitle>Let the agent reach registry.npmjs.org?</PermissionRequestTitle>
      <PermissionRequestDescription>To install the two packages in the plan. No other domains.</PermissionRequestDescription>
      <PermissionScope>
        <PermissionScopeItem label="Domain">registry.npmjs.org</PermissionScopeItem>
        <PermissionScopeItem label="Methods">GET only</PermissionScopeItem>
      </PermissionScope>
      <PermissionDuration />
      <PermissionRequestActions />
    </PermissionRequest>
  );
}

function PermissionRequestDemos() {
  return (
    <div className="grid w-full justify-items-center gap-10">
      <PermissionRequestDemo />
      <NetworkPermissionDemo />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Plan review: a purchasing agent proposes how to restock              */
/* ------------------------------------------------------------------ */

function PlanReviewDemo() {
  const [status, setStatus] = useState<PlanReviewStatus>("reviewing");
  const [key, setKey] = useState(0);
  return (
    <div className="grid w-full max-w-xl gap-3">
      <PlanReview
        key={key}
        status={status}
        title="Restock the office for March"
        description="Based on last quarter's orders. Nothing is bought until you approve the final step."
        steps={[
          { id: "a", title: "Count what is left from the February order", detail: "inventory.xlsx" },
          { id: "b", title: "Ask three suppliers for quotes", detail: "Office Supply Co., Paperline, BüroDirekt" },
          { id: "c", title: "Pick the cheapest with delivery by Friday" },
          { id: "d", title: "Pay with the company card", detail: "Visa •••• 4412" },
          { id: "e", title: "File the invoice in Accounting" },
        ]}
        onApprove={() => setStatus("approved")}
        onReject={() => setStatus("rejected")}
      />
      {status !== "reviewing" ? (
        <button
          type="button"
          className="inline-flex h-8 w-fit items-center rounded-full border border-input px-3 text-label text-foreground pressable hover:border-foreground hover:bg-accent focus-ring"
          onClick={() => {
            setStatus("reviewing");
            setKey((k) => k + 1);
          }}
        >
          Review again
        </button>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Change review: the refactor, file by file                            */
/* ------------------------------------------------------------------ */

const changeSet = [
  {
    path: "src/session.ts",
    diff: `@@ -1,3 +1,4 @@
 import { parse } from "cookie";
+import { sessions } from "./store";

 export const COOKIE = "sid";
@@ -12,7 +13,6 @@
 export async function getSession(req: Request) {
-  const raw = req.headers.get("cookie") ?? "";
-  const token = parse(raw).session;
+  const token = readSessionCookie(req);
   if (!token) return null;
-  return db.session.find(token);
+  return sessions.verify(token);
 }`,
  },
  {
    path: "src/routes/login.tsx",
    diff: `@@ -10,6 +10,5 @@
 export async function action({ request }: ActionArgs) {
-  const raw = request.headers.get("cookie") ?? "";
-  const session = await getSession(parse(raw));
+  const session = await getSession(request);
   if (session) return redirect("/account");`,
  },
  {
    path: "src/cookies.ts",
    change: "added" as const,
    diff: `@@ -0,0 +1,5 @@
+import { parse } from "cookie";
+
+export function readSessionCookie(req: Request) {
+  return parse(req.headers.get("cookie") ?? "").session ?? null;
+}`,
  },
];

function ChangeReviewDemo() {
  const [status, setStatus] = useState<"reviewing" | "applied">("reviewing");
  return <ChangeReview className="w-full max-w-4xl" files={changeSet} status={status} onApply={() => setStatus("applied")} />;
}

/* ------------------------------------------------------------------ */
/* Error recovery: checkout fails for the purchasing agent              */
/* ------------------------------------------------------------------ */

function ErrorRecoveryDemo() {
  const [status, setStatus] = useState<ErrorRecoveryStatus>("failed");
  return (
    <div className="grid w-full max-w-xl gap-3">
      <ErrorRecovery status={status}>
        <ErrorRecoveryHeader>after 2 min 10 s</ErrorRecoveryHeader>
        <ErrorRecoveryTitle>The order was not placed</ErrorRecoveryTitle>
        <ErrorRecoveryCause error="POST /checkout/pay → 504 Gateway Timeout (officesupply.example)">
          The supplier's payment page timed out three times. Your card was not charged. The store may be having trouble; this is a guess from the error, not a confirmed outage.
        </ErrorRecoveryCause>
        <ErrorRecoveryAttempts
          attempts={[
            { label: "Submitted the payment form", duration: 30_000, detail: "504 after 30 s" },
            { label: "Waited a minute and submitted again", duration: 61_000, detail: "504 after 30 s" },
            { label: "Checked the store's status page", status: "success", duration: 2_100, detail: "No incident reported" },
          ]}
        />
        <ErrorRecoveryActions>
          <ErrorRecoveryRetry onClick={() => setStatus("retrying")} />
          <ErrorRecoveryRetryWithChanges placeholder="E.g. order from Paperline instead" onSubmit={() => setStatus("retrying")} />
          <ErrorRecoveryHandover onClick={() => setStatus("handed-over")} />
        </ErrorRecoveryActions>
      </ErrorRecovery>
      {status !== "failed" ? (
        <button type="button" className="inline-flex h-8 w-fit items-center rounded-full border border-input px-3 text-label text-foreground pressable hover:border-foreground hover:bg-accent focus-ring" onClick={() => setStatus("failed")}>
          Show the failure again
        </button>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Confidence: a research agent's answer                                */
/* ------------------------------------------------------------------ */

function ConfidenceDemo() {
  return (
    <div className="grid w-full max-w-xl grid-cols-1 gap-6">
      <div className="grid grid-cols-1 gap-2">
        <p className="text-body">Germany's grant covers up to 70% of a €30,000 install for owner-occupied homes.</p>
        <Confidence level="high" reason="Stated on the agency's own page, updated last month." />
      </div>
      <div className="grid grid-cols-1 gap-2">
        <p className="text-body">Italy's 65% credit will be extended into 2026.</p>
        <Confidence level="low" reason="One news source says so; the ministry has published nothing yet." />
      </div>
      <Confidence
        variant="block"
        level="medium"
        reason="France's income caps changed in January; two of five sources still quote the old table."
        calibrated={{ probability: 0.74, basis: "on 1,204 past answers about public subsidies" }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Interrupt: a shopping agent at work                                  */
/* ------------------------------------------------------------------ */

const shoppingSteps = ["Opening officesupply.example", "Searching for A4 paper, 80 g", "Comparing 3 offers", "Filling in the delivery address"];

function InterruptDemo() {
  const { t } = useReplay(8000);
  const startedAt = useRef(Date.now());
  const [status, setStatus] = useState<InterruptStatus>("running");
  const [pausedAt, setPausedAt] = useState<number>();
  const [steered, setSteered] = useState<string>();
  const activity = shoppingSteps[Math.min(Math.floor(t / 2000), shoppingSteps.length - 1)];
  return (
    <div className="grid w-full max-w-xl gap-3">
      <Interrupt
        status={status}
        activity={activity}
        startedAt={startedAt.current}
        pausedAt={pausedAt}
        duration={Date.now() - startedAt.current}
        onPause={() => {
          setPausedAt(Date.now());
          setStatus("paused");
        }}
        onResume={() => setStatus("running")}
        onStop={() => {
          setStatus("stopping");
          setTimeout(() => setStatus("stopped"), 800);
        }}
        onSteer={setSteered}
      />
      {steered ? <p className="text-caption text-muted-foreground">Sent to the agent: “{steered}”</p> : null}
      {status === "stopped" ? (
        <button type="button" className="inline-flex h-8 w-fit items-center rounded-full border border-input px-3 text-label text-foreground pressable hover:border-foreground hover:bg-accent focus-ring" onClick={() => setStatus("running")}>
          Start again
        </button>
      ) : (
        <p className="text-caption text-muted-foreground">Press Esc anywhere on this page to stop.</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Handoff: the shopping agent needs the person to sign in              */
/* ------------------------------------------------------------------ */

function HandoffDemo() {
  const { done } = useReplay(2500);
  const [state, setState] = useState<HandoffState | null>(null);
  const since = useRef(Date.now());
  const current: HandoffState = state ?? (done ? "requested" : "agent");
  return (
    <Handoff
      className="w-full max-w-2xl"
      state={current}
      agentName="Shopper"
      since={since.current}
      reason={
        current === "requested"
          ? "The store asks for a one-time code sent to your phone. Shopper will not read or type it."
          : current === "human"
            ? "Shopper is paused and watching. Give control back when you have signed in."
            : "Filling in the delivery address on officesupply.example"
      }
      onTakeOver={() => {
        since.current = Date.now();
        setState("human");
      }}
      onGiveBack={() => {
        since.current = Date.now();
        setState("agent");
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Audit log                                                            */
/* ------------------------------------------------------------------ */

const day = new Date("2026-12-14T09:00:00").getTime();
const min = 60_000;
const auditEntries: AuditEntry[] = [
  { id: "1", at: day, actor: { name: "Ana Ruiz", type: "human" }, action: "Approved plan", target: "Restock the office for March", outcome: "allowed", detail: "1 step edited, 1 added" },
  { id: "2", at: day + 2 * min, actor: { name: "shopper", type: "agent" }, action: "Requested quotes", target: "3 suppliers", outcome: "done" },
  { id: "3", at: day + 9 * min, actor: { name: "shopper", type: "agent" }, action: "Requested permission", target: "spend €212.40", outcome: "done" },
  { id: "4", at: day + 11 * min, actor: { name: "Ana Ruiz", type: "human" }, action: "Allowed purchase", target: "order OS-1182", outcome: "allowed", detail: "Once, Visa •••• 4412" },
  { id: "5", at: day + 11 * min + 20_000, actor: { name: "shopper", type: "agent" }, action: "Submitted payment", target: "order OS-1182", outcome: "failed", detail: "504 from the store" },
  { id: "6", at: day + 14 * min, actor: { name: "payments", type: "system" }, action: "Confirmed no charge", target: "Visa •••• 4412", outcome: "done" },
  { id: "7", at: day + 15 * min, actor: { name: "Ana Ruiz", type: "human" }, action: "Took over checkout", target: "officesupply.example", outcome: "done" },
];

function AuditLogDemo() {
  return <AuditLog className="w-full max-w-3xl" entries={auditEntries} />;
}

/** slug → demo for the execution-trust area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "run-timeline": { Demo: RunTimelineDemo, timed: true },
  terminal: { Demo: TerminalDemo, timed: true },
  "task-queue": { Demo: TaskQueueDemo, timed: true },
  artifact: { Demo: ArtifactDemo, timed: true },
  "web-preview": { Demo: WebPreviewDemo },
  checkpoint: { Demo: CheckpointDemo },
  "permission-request": { Demo: PermissionRequestDemos, timed: true },
  "plan-review": { Demo: PlanReviewDemo },
  "change-review": { Demo: ChangeReviewDemo },
  "error-recovery": { Demo: ErrorRecoveryDemo },
  confidence: { Demo: ConfidenceDemo },
  interrupt: { Demo: InterruptDemo, timed: true },
  handoff: { Demo: HandoffDemo, timed: true },
  "audit-log": { Demo: AuditLogDemo },
};
