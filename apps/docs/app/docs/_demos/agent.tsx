"use client";

import {
  Approval,
  ApprovalActions,
  ApprovalApprove,
  ApprovalDescription,
  ApprovalDetails,
  ApprovalHeader,
  ApprovalReject,
  ApprovalTitle,
  Badge,
  Button,
  Citation,
  DiffView,
  Elapsed,
  Message,
  MessageActions,
  MessageAuthor,
  MessageContent,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  Step,
  StepDescription,
  StepList,
  StepTitle,
  StreamingText,
  Thinking,
  ToolCall,
  UsageMeter,
  parseUnifiedDiff,
  toast,
  type ActivityStatus,
  type ApprovalStatus,
} from "@kairos-ds/ui";
import { useEffect, useRef, useState } from "react";
import { useReplay } from "./use-replay";

const patch = `@@ -12,7 +12,6 @@
 export async function getSession(req: Request) {
-  const raw = req.headers.get("cookie") ?? "";
-  const token = parse(raw).session;
+  const token = readSessionCookie(req);
   if (!token) return null;
-  return db.session.find(token);
+  return sessions.verify(token);
 }`;

const diffLines = parseUnifiedDiff(patch);

export function ApprovalDemo() {
  const { t } = useReplay(1500);
  const [status, setStatus] = useState<ApprovalStatus>("pending");
  const [decidedAt, setDecidedAt] = useState<number>();
  const requestedAt = useRef(Date.now() + 1500);
  if (t < 1500) {
    return (
      <div className="grid gap-1">
        <ToolCall name="read_file" target="src/session.ts" status="success" duration={310} />
        <ToolCall name="edit_file" target="src/session.ts" status="running" startedAt={Date.now() - t} />
      </div>
    );
  }
  return (
    <div className="grid gap-1">
      <ToolCall name="read_file" target="src/session.ts" status="success" duration={310} />
      <ToolCall name="edit_file" target="src/session.ts" status={status === "pending" ? "pending" : status === "approved" ? "success" : "cancelled"} />
      <Approval
        className="mt-3"
        status={status}
        requestedAt={requestedAt.current}
        decidedAt={decidedAt}
        decidedBy="you"
        onDecision={(d) => {
          setDecidedAt(Date.now());
          setStatus(d);
        }}
      >
        <ApprovalHeader />
        <ApprovalTitle>Apply 3 changes to session.ts?</ApprovalTitle>
        <ApprovalDescription>Tests run right after. Nothing is committed or pushed.</ApprovalDescription>
        <ApprovalDetails label="Show changes" openLabel="Hide changes">
          <DiffView file="src/session.ts" lines={diffLines} />
        </ApprovalDetails>
        <ApprovalActions>
          <ApprovalApprove>Apply changes</ApprovalApprove>
          <ApprovalReject />
        </ApprovalActions>
      </Approval>
    </div>
  );
}

const calls: { name: string; target: string; at: number; took: number; status?: ActivityStatus; output?: string }[] = [
  { name: "list_files", target: "src/", at: 0, took: 240, output: "auth.ts\nsession.ts\nroutes/\n  login.tsx" },
  { name: "read_file", target: "src/session.ts", at: 400, took: 310, output: 'export async function getSession(req: Request) {\n  const raw = req.headers.get("cookie") ?? "";\n  …' },
  { name: "grep", target: '"getSession("', at: 900, took: 520, output: "src/routes/login.tsx:14\nsrc/routes/account.tsx:9" },
  { name: "run_tests", target: "auth", at: 1600, took: 2400, status: "error", output: "1 failed: login › redirects after sign-in\nExpected 302, received 200" },
];

export function ToolCallDemo() {
  const { t } = useReplay(4400);
  return (
    <div className="grid w-full max-w-xl gap-0.5">
      {calls
        .filter((c) => t >= c.at)
        .map((c) => {
          const done = t >= c.at + c.took;
          return (
            <ToolCall
              key={c.name}
              name={c.name}
              target={c.target}
              status={done ? c.status ?? "success" : "running"}
              startedAt={Date.now() - (t - c.at)}
              duration={c.took}
              input={done ? `{ "target": ${JSON.stringify(c.target)} }` : undefined}
              output={done ? c.output : undefined}
            />
          );
        })}
    </div>
  );
}

const plan = [
  { title: "Read the auth module", detail: "4 files, 380 lines", until: 900 },
  { title: "Move cookie parsing into one helper", detail: "session.ts", until: 2200 },
  { title: "Update the two call sites", detail: "login.tsx, account.tsx", until: 3200 },
  { title: "Run the auth tests", detail: "", until: 4200 },
];

export function StepListDemo() {
  const { t } = useReplay(4200);
  return (
    <StepList className="w-full max-w-md">
      {plan.map((step, i) => {
        const prev = i === 0 ? 0 : plan[i - 1]!.until;
        const status: ActivityStatus = t >= step.until ? "success" : t >= prev ? "running" : "pending";
        return (
          <Step key={step.title} status={status}>
            <StepTitle>{step.title}</StepTitle>
            {step.detail && status !== "pending" ? <StepDescription className="font-mono text-overline">{step.detail}</StepDescription> : null}
          </Step>
        );
      })}
    </StepList>
  );
}

export function ThinkingDemo() {
  const { t, done } = useReplay(3000);
  const started = useRef(Date.now());
  return (
    <Thinking active={!done} startedAt={started.current} duration={done ? 3000 : undefined} defaultOpen className="max-w-lg">
      <p>
        The login route reads the cookie itself, and so does the account route. If both go through one helper, the
        session format can change in one place.
        {t > 1500 ? " The tests mock `parse`, so they will need the helper mocked instead." : ""}
      </p>
    </Thinking>
  );
}

const answer =
  "The session cookie was parsed in two places, so I moved it into readSessionCookie() in session.ts and pointed both routes at it. One test still mocks the old parser; I left it failing so you can decide whether to update it or keep the old behaviour.";

export function StreamingTextDemo() {
  const { t, done } = useReplay(4000);
  const words = answer.split(" ");
  const shown = done ? answer : words.slice(0, Math.floor((t / 4000) * words.length)).join(" ");
  return (
    <StreamingText streaming={!done} className="max-w-prose">
      <p>{shown}</p>
    </StreamingText>
  );
}

export function MessageDemo() {
  return (
    <div className="grid w-full max-w-xl gap-6">
      <Message from="user">
        <MessageContent>Make the login page accessible, and tell me what you change.</MessageContent>
      </Message>
      <Message from="agent">
        <MessageAuthor>
          Agent <Badge variant="ai">Generated</Badge>
        </MessageAuthor>
        <MessageContent>
          <p>Three changes: the email field now has a visible label, errors are announced, and the submit button keeps focus while it works.</p>
        </MessageContent>
        <MessageActions>
          <Button size="sm" variant="ghost">Copy</Button>
          <Button size="sm" variant="ghost">Retry</Button>
        </MessageActions>
      </Message>
      <Message from="system">
        <MessageContent>Run 42 finished · 38 s</MessageContent>
      </Message>
    </div>
  );
}

export function PromptInputDemo() {
  const [status, setStatus] = useState<"idle" | "streaming">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <PromptInput
      className="w-full max-w-xl"
      status={status}
      onSubmit={(prompt) => {
        setStatus("streaming");
        toast("Sent", { description: prompt.length > 60 ? `${prompt.slice(0, 60)}…` : prompt });
        timer.current = setTimeout(() => setStatus("idle"), 4000);
      }}
      onStop={() => {
        clearTimeout(timer.current);
        setStatus("idle");
        toast("Stopped");
      }}
    >
      <PromptInputTextarea />
      <PromptInputToolbar>
        <span className="font-mono text-overline text-muted-foreground">
          {status === "streaming" ? "Working…" : "Enter to send · Shift+Enter for a new line"}
        </span>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}

export function DiffViewDemo() {
  return <DiffView file="src/session.ts" lines={diffLines} className="w-full max-w-2xl" />;
}

export function CitationDemo() {
  return (
    <p className="max-w-prose text-body">
      Session cookies should be marked HttpOnly so scripts cannot read them
      <Citation
        index={1}
        href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies"
        title="Using HTTP cookies"
        quote="A cookie with the HttpOnly attribute can't be accessed by JavaScript."
      />
      , and SameSite=Lax is a sensible default for sign-in flows
      <Citation
        index={2}
        href="https://web.dev/articles/samesite-cookies-explained"
        title="SameSite cookies explained"
        quote="Lax is a good default for cookies that affect the display of the site."
      />
      .
    </p>
  );
}

export function UsageMeterDemo() {
  const { t } = useReplay(4000);
  const context = 40_000 + (t / 4000) * 135_000;
  return (
    <div className="grid w-full max-w-sm gap-5">
      <UsageMeter label="Context" value={Math.round(context)} max={200_000} />
      <UsageMeter
        label="Budget"
        value={0.42 + (t / 4000) * 0.3}
        max={1}
        format={(n) => `$${n.toFixed(2)}`}
      />
    </div>
  );
}

export function ElapsedDemo() {
  const started = useRef(Date.now());
  return (
    <dl className="grid grid-cols-[auto_auto] items-baseline gap-x-6 gap-y-2 text-body-sm">
      <dt className="text-muted-foreground">Running for</dt>
      <dd><Elapsed since={started.current} /></dd>
      <dt className="text-muted-foreground">Timecode</dt>
      <dd><Elapsed since={started.current} format="timecode" /></dd>
      <dt className="text-muted-foreground">Finished in</dt>
      <dd><Elapsed since={0} until={64_000} /></dd>
    </dl>
  );
}
