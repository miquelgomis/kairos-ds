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
  AuditLog,
  Avatar,
  AvatarFallback,
  ChangeReview,
  Confidence,
  CoverImagePicker,
  DiffView,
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
  HumanCall,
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
  PostSettingsPanel,
  PostStatusBadge,
  PublishPanel,
  RevisionHistory,
  SaveStatus,
  SeoPreview,
  TaxonomyPicker,
  ToolbarButton,
  WordCount,
  parseUnifiedDiff,
  type ApprovalStatus,
  type AuditEntry,
  type CallHumanCallRequest,
  type ConfidenceLevel,
  type ErrorRecoveryStatus,
  type HandoffState,
  type HumanCallStatus,
  type InterruptStatus,
  type PermissionStatus,
  type PlanReviewStatus,
  type Revision,
  type SaveStatusValue,
  type TaxonomyTerm,
} from "@kairos-ds/ui";
import {
  CommentComposerLite,
  EditorBubbleMenu,
  EditorImageBlock,
  EditorOutline,
  EditorRoot,
  EditorSurface,
  EditorToolbar,
  EmbedBlock,
  LinkEditor,
  MentionPicker,
  RichTextEditor,
  SlashCommandMenu,
  defaultEditorFeatures,
  defaultSlashCommandItems,
  filterSlashCommandItems,
  useRichTextEditor,
  type MentionItem,
  type MentionSource,
  type SlashCommandItem,
} from "@kairos-ds/ui/editor";
import { MarkdownEditor } from "@kairos-ds/ui/code";
import { HumanCallComposer } from "@kairos-ds/ui/dnd";
import { BookOpen, Bot, FileText, Hash, Megaphone, MessageSquare, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { photo } from "../../_demos/media";
import { join, pick, text, type Control, type PlaygroundEntry, type Props } from "../types";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** A select's value as a literal type, or undefined when left out. */
const lit = <T extends string>(v: unknown) => (typeof v === "string" && v ? (v as T) : undefined);
/** A number field's value, or the fallback. */
const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
/** A whole number between min and max. */
const clamp = (v: unknown, fallback: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(num(v, fallback))));
/** A text field's value, or undefined when empty. */
const opt = (v: unknown) => text(v) || undefined;
/** The attributes without the named playground-only ones (`name="…"`, `name={…}` or a bare `name`). */
const strip = (attrs: string, ...names: string[]) =>
  names
    .reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}(=("[^"]*"|\\{[^}]*\\}))?(?=\\s|$)`, "g"), ""), attrs)
    .trim();
/** `Name a b` from parts, dropping the empty ones. */
const tag = (name: string, ...parts: string[]) => join(name, parts.filter(Boolean).join(" "));
/** A JSX attribute for a string, or "" when empty. */
const str = (name: string, v: unknown) => (text(v) ? `${name}=${JSON.stringify(text(v))}` : "");
const count = (def: number, max: number, description: string): Control => ({ name: "count", kind: "number", default: String(def), description: `${description} (1–${max}).` });
const noop = () => {};
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * A moment some seconds before the stage mounted, set after mount so render stays pure: timers that count up
 * ("waiting 0:42") start from a sensible value instead of a fixed date that drifts.
 */
function useAgo(seconds: number, on = true) {
  const [at, setAt] = useState<number>();
  useEffect(() => {
    setAt(on ? Date.now() - seconds * 1000 : undefined);
  }, [seconds, on]);
  return at;
}

const w18 = "w-[min(18rem,calc(100vw-6rem))]";
const w20 = "w-[min(20rem,calc(100vw-6rem))]";
const w28 = "w-[min(28rem,calc(100vw-6rem))]";
const w32 = "w-[min(32rem,calc(100vw-6rem))]";
const w36 = "w-[min(36rem,calc(100vw-6rem))]";
const w40 = "w-[min(40rem,calc(100vw-6rem))]";
const w42 = "w-[min(42rem,calc(100vw-6rem))]";
const wide = "w-[min(56rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]";
const medium = "w-[min(42rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]";

/* -------------------------------------------------------------------------- */
/* Sample content                                                             */
/* -------------------------------------------------------------------------- */

/** "Now" for the samples: 16 December 2026, 10:00 UTC. */
const NOW = Date.UTC(2026, 11, 16, 10, 0);
const MIN = 60_000;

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

/** Decisions per hunk, keyed `path#index`. */
const decisions: Record<string, "accepted" | "rejected"> = {
  "src/session.ts#0": "accepted",
  "src/session.ts#1": "accepted",
  "src/routes/login.tsx#0": "accepted",
  "src/cookies.ts#0": "rejected",
};

const day = Date.UTC(2026, 11, 14, 9, 0);
const auditEntries: AuditEntry[] = [
  { id: "1", at: day, actor: { name: "Ana Ruiz", type: "human" }, action: "Approved plan", target: "Restock the office for March", outcome: "allowed", detail: "1 step edited, 1 added" },
  { id: "2", at: day + 2 * MIN, actor: { name: "shopper", type: "agent" }, action: "Requested quotes", target: "3 suppliers", outcome: "done" },
  { id: "3", at: day + 9 * MIN, actor: { name: "shopper", type: "agent" }, action: "Requested permission", target: "spend €212.40", outcome: "done" },
  { id: "4", at: day + 11 * MIN, actor: { name: "Ana Ruiz", type: "human" }, action: "Allowed purchase", target: "order OS-1182", outcome: "allowed", detail: "Once, Visa •••• 4412" },
  { id: "5", at: day + 11 * MIN + 20_000, actor: { name: "shopper", type: "agent" }, action: "Submitted payment", target: "order OS-1182", outcome: "failed", detail: "504 from the store" },
  { id: "6", at: day + 14 * MIN, actor: { name: "payments", type: "system" }, action: "Confirmed no charge", target: "Visa •••• 4412", outcome: "done" },
  { id: "7", at: day + 15 * MIN, actor: { name: "Ana Ruiz", type: "human" }, action: "Took over checkout", target: "officesupply.example", outcome: "done" },
];

const planSteps = [
  { id: "a", title: "Count what is left from the February order", detail: "inventory.xlsx" },
  { id: "b", title: "Ask three suppliers for quotes", detail: "Office Supply Co., Paperline, BüroDirekt" },
  { id: "c", title: "Pick the cheapest with delivery by Friday" },
  { id: "d", title: "Pay with the company card", detail: "Visa •••• 4412" },
  { id: "e", title: "File the invoice in Accounting" },
];

const people: MentionItem[] = [
  { id: "ana", label: "Ana López", description: "Editor" },
  { id: "ben", label: "Ben Okafor", description: "Staff writer" },
  { id: "chen", label: "Chen Wei", description: "Photo desk" },
  { id: "dara", label: "Dara Novak", description: "Legal" },
];
const pages: MentionItem[] = [
  { id: "pricing", label: "Pricing", description: "/pricing", icon: <FileText /> },
  { id: "changelog", label: "Changelog", description: "/changelog", icon: <BookOpen /> },
  { id: "style", label: "Style guide", description: "/docs/style", icon: <Hash /> },
];
const mentions: MentionSource[] = [
  { char: "@", label: "People", items: (q) => people.filter((p) => p.label.toLowerCase().includes(q.toLowerCase())) },
  { char: "#", label: "Pages", kind: "page", items: (q) => pages.filter((p) => p.label.toLowerCase().includes(q.toLowerCase())) },
];

/** Pretends to upload: reports progress for a second, then returns a local image. */
async function fakeUpload(file: File, { onProgress }: { onProgress: (f: number) => void }) {
  for (let i = 1; i <= 10; i++) {
    await wait(100);
    onProgress(i / 10);
  }
  return photo(file.name || "upload", 1600, 900);
}

const tagTerms: TaxonomyTerm[] = [
  { id: "engineering", label: "Engineering", count: 42 },
  { id: "design", label: "Design", count: 18 },
  { id: "release-notes", label: "Release notes", count: 31 },
  { id: "guides", label: "Guides", count: 12 },
  { id: "billing", label: "Billing", parentId: "guides", count: 4 },
  { id: "teams", label: "Teams", parentId: "guides", count: 3 },
];
const topTags = tagTerms.filter((t) => !t.parentId);
const categoryTerms = tagTerms.filter((t) => t.id === "guides" || t.parentId);

const sampleHtml = `<h2>Why the build got slow</h2><p>Our CI time doubled in a year. Most of it was <strong>cache misses</strong> on dependencies we rarely change, and a test runner that started a browser per file.</p><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Pin the lockfile hash in the cache key</p></li><li data-type="taskItem" data-checked="false"><p>Share one browser across test files</p></li></ul><blockquote><p>The fastest build step is the one you skip.</p></blockquote>`;

const revisions: Revision[] = [
  {
    id: "r4",
    createdAt: NOW - 4 * MIN,
    kind: "autosave",
    author: { name: "Ana López" },
    content: "Our CI time doubled in a year. Most of it was cache misses on dependencies we rarely change.\n\nThe fastest build step is the one you skip.",
  },
  {
    id: "r3",
    createdAt: NOW - 52 * MIN,
    kind: "manual",
    label: "Before legal review",
    author: { name: "Ana López" },
    content: "Our CI time doubled in a year. Most of it was cache misses on packages we never change.\n\nThe fastest step is the one you skip.",
  },
  { id: "r2", createdAt: NOW - 26 * 60 * MIN, kind: "published", author: { name: "Ben Okafor" }, content: "CI got slow. Most of it was cache misses.\n\nThe fastest step is the one you skip." },
  { id: "r1", createdAt: NOW - 3 * 1440 * MIN, kind: "autosave", author: { name: "Ben Okafor" }, content: "CI got slow." },
];

const orderCall: CallHumanCallRequest = {
  to: "+34600111412",
  message:
    "Hi Marta, this is the purchasing assistant. The office order from Paperline comes to €212.40: forty reams of paper and twelve toner cartridges, delivered Friday. Should I place it?",
  options: [
    { id: "approve", label: "Approve", reply: "Thanks, I'll place the order now and send you the invoice." },
    { id: "decline", label: "Decline", reply: "Understood. I won't order anything." },
    { id: "callback", label: "Ask me at 3 pm", reply: "I'll call you back at 3 pm." },
  ],
  answer_mode: "keypad_voice",
  retries: 2,
};

const outline = [
  { id: 1, level: 2, text: "Install" },
  { id: 2, level: 3, text: "On macOS" },
  { id: 3, level: 3, text: "On Windows" },
  { id: 4, level: 2, text: "Configure" },
  { id: 5, level: 3, text: "Environment variables" },
  { id: 6, level: 2, text: "Deploy" },
];
const skippedOutline = [...outline.slice(0, 4), { id: 7, level: 4, text: "Advanced flags" }, outline[5]!];

const handoffReasons: Record<HandoffState, string> = {
  agent: "Filling in the delivery address on officesupply.example",
  requested: "The store asks for a one-time code sent to your phone. Shopper will not read or type it.",
  human: "Shopper is paused and watching. Give control back when you have signed in.",
};

/**
 * A raster image served by the docs: EditorImageBlock only accepts raster data URIs and URLs (sanitizeImageSrc drops
 * the SVG data URIs that photo() makes), so the image sample needs a real file.
 */
const posterImage = "/demo/kairos-loop-poster.webp";

const sampleWords =
  "A meta description that says what the page is about, in one or two sentences. Keep it under 160 characters so search results show it whole.";

/* -------------------------------------------------------------------------- */
/* Stateful stages                                                            */
/* -------------------------------------------------------------------------- */

function ApprovalStage(p: Props) {
  const status = lit<ApprovalStatus>(p.status) ?? "pending";
  const decided = status !== "pending";
  const askedAt = useAgo(42);
  return (
    <Approval
      {...pick(p, "title", "description", "details", "approveLabel", "waiting", "status")}
      status={status}
      requestedAt={p.waiting || decided ? askedAt : undefined}
      decidedAt={decided && askedAt !== undefined ? askedAt + 38_000 : undefined}
      onDecision={noop}
    >
      <ApprovalHeader />
      <ApprovalTitle>{text(p.title)}</ApprovalTitle>
      {p.description ? <ApprovalDescription>{text(p.description)}</ApprovalDescription> : null}
      {p.details ? (
        <ApprovalDetails label="Show changes" openLabel="Hide changes">
          <DiffView file="src/session.ts" lines={diffLines} />
        </ApprovalDetails>
      ) : null}
      <ApprovalActions>
        <ApprovalApprove>{text(p.approveLabel) || "Approve"}</ApprovalApprove>
        <ApprovalReject />
      </ApprovalActions>
    </Approval>
  );
}

function PermissionStage(p: Props) {
  const status = lit<PermissionStatus>(p.status) ?? "pending";
  const decided = status !== "pending";
  const askedAt = useAgo(42);
  return (
    <PermissionRequest
      {...pick(p, "title", "description", "scope", "duration", "allowLabel", "denyLabel", "waiting", "grants", "status")}
      status={status}
      grants={p.grants === "once" ? ["once"] : ["once", "session", "always"]}
      requestedAt={p.waiting || decided ? askedAt : undefined}
      decidedAt={decided && askedAt !== undefined ? askedAt + 38_000 : undefined}
      decidedBy="you"
      onDecision={noop}
    >
      <PermissionRequestHeader />
      <PermissionRequestTitle>{text(p.title)}</PermissionRequestTitle>
      {p.description ? <PermissionRequestDescription>{text(p.description)}</PermissionRequestDescription> : null}
      {p.scope ? (
        <PermissionScope>
          <PermissionScopeItem label="Domain">registry.npmjs.org</PermissionScopeItem>
          <PermissionScopeItem label="Methods">GET only</PermissionScopeItem>
        </PermissionScope>
      ) : null}
      {p.duration ? <PermissionDuration /> : null}
      <PermissionRequestActions allowLabel={opt(p.allowLabel)} denyLabel={opt(p.denyLabel)} />
    </PermissionRequest>
  );
}

function HandoffStage(p: Props) {
  const state = lit<HandoffState>(p.state) ?? "agent";
  const since = useAgo(95, p.since === true);
  return (
    <Handoff
      {...pick(p, "reason", "since", "icon", "state", "agentName")}
      state={state}
      agentName={opt(p.agentName)}
      reason={p.reason ? handoffReasons[state] : undefined}
      since={since}
      icon={p.icon ? <Bot /> : undefined}
      onTakeOver={noop}
      onGiveBack={noop}
    />
  );
}

function InterruptStage(p: Props) {
  const status = lit<InterruptStatus>(p.status) ?? "running";
  const startedAt = useAgo(74, p.timer === true);
  return (
    <Interrupt
      {...pick(p, "activity", "steer", "timer", "status")}
      status={status}
      activity={opt(p.activity)}
      startedAt={startedAt}
      pausedAt={status === "paused" ? startedAt : undefined}
      onStop={noop}
      onPause={noop}
      onResume={noop}
      onSteer={p.steer ? noop : undefined}
    />
  );
}

function HumanCallStage(p: Props) {
  const status = lit<HumanCallStatus>(p.status) ?? "queued";
  const startedAt = useAgo(23, status === "in_progress");
  const notification = p.variant === "notification";
  const answered = status === "answered" && !notification;
  return (
    <HumanCall
      {...pick(p, "withOptions", "status", "to", "recipientName", "country", "message", "callId", "error")}
      status={status}
      to={opt(p.to)}
      recipientName={opt(p.recipientName)}
      country={opt(p.country)}
      message={opt(p.message)}
      callId={opt(p.callId)}
      options={p.withOptions && !notification ? orderCall.options : undefined}
      startedAt={startedAt}
      connectedAt={p.phase === "connected" ? startedAt : undefined}
      optionId={answered ? "approve" : null}
      optionLabel={answered ? "Approve" : null}
      answerMethod={answered ? "voice" : null}
      transcript={answered ? "yes, go ahead" : null}
      error={opt(p.error) ?? (status === "failed" ? "The carrier rejected the number." : undefined)}
      onCancel={noop}
      onRetry={noop}
    />
  );
}

function SaveStatusStage(p: Props) {
  const savedAt = useAgo(120, p.withTime === true);
  return <SaveStatus {...pick(p, "withTime", "status")} status={lit<SaveStatusValue>(p.status) ?? "saved"} savedAt={savedAt} onRetry={noop} onResolve={noop} />;
}

/** A live editor with words selected, so the bubble menu is open without a click. */
function BubbleMenuStage({ blockType, comment }: Props) {
  const editor = useRichTextEditor({
    label: "Draft",
    defaultValue:
      "<p>Select any words in this paragraph. The bubble menu appears above them with marks, a link button and Turn into. Press Alt+F10 to reach it from the keyboard.</p>",
  });
  useEffect(() => {
    if (!editor) return;
    const id = setTimeout(() => editor.chain().focus().setTextSelection({ from: 8, to: 25 }).run(), 60);
    return () => clearTimeout(id);
  }, [editor]);
  return (
    <EditorRoot editor={editor}>
      <div className="min-h-40 rounded-lg border border-input bg-card px-4 pt-14 pb-3">
        <EditorSurface />
      </div>
      <EditorBubbleMenu blockType={blockType as boolean}>
        {comment ? (
          <ToolbarButton aria-label="Comment">
            <MessageSquare />
          </ToolbarButton>
        ) : null}
      </EditorBubbleMenu>
    </EditorRoot>
  );
}

function ToolbarStage({ blockType, groups, end }: Props) {
  const editor = useRichTextEditor({ label: "Notes", defaultValue: "<p>Select a word and press a button. The toolbar follows the selection.</p>" });
  return (
    <div className="rounded-lg border border-input bg-card">
      <EditorRoot editor={editor}>
        <EditorToolbar
          className="border-b border-border p-1.5"
          blockType={blockType as boolean}
          groups={
            groups === "custom"
              ? [
                  { id: "marks", label: "Text style", items: ["bold", "italic", "underline", "code"] },
                  { id: "link", label: "Link", items: ["link"] },
                  { id: "lists", label: "Lists", items: ["bulletList", "orderedList", "taskList"] },
                  {
                    id: "custom",
                    label: "Assist",
                    items: [
                      {
                        id: "callout",
                        label: "Callout",
                        icon: <Megaphone aria-hidden strokeWidth={1.75} />,
                        isActive: (e) => e.isActive("blockquote"),
                        run: (e) => e.chain().focus().toggleWrap("blockquote").run(),
                      },
                    ],
                  },
                  { id: "history", label: "History", items: ["undo", "redo"] },
                ]
              : undefined
          }
          end={end ? <SaveStatus status="saved" announceChanges={false} className="max-sm:hidden" /> : undefined}
        />
        <div className="min-h-32 px-4 py-3">
          <EditorSurface />
        </div>
      </EditorRoot>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Entries                                                                    */
/* -------------------------------------------------------------------------- */

/** Playgrounds for the editor area. */
export const editor: Record<string, PlaygroundEntry> = {
  // The docs demo plays a timed sequence; here the decision card shows at once.
  approval: {
    render: (p) => <ApprovalStage {...p} />,
    extra: [
      { name: "title", kind: "text", default: "Apply 3 changes to session.ts?", description: "ApprovalTitle." },
      { name: "description", kind: "text", default: "Tests run right after. Nothing is committed or pushed.", description: "ApprovalDescription. Empty leaves it out." },
      { name: "details", kind: "boolean", default: true, description: "ApprovalDetails with a DiffView." },
      { name: "approveLabel", kind: "text", default: "Apply changes", description: "ApprovalApprove text." },
      { name: "waiting", kind: "boolean", default: true, description: "requestedAt: the header counts how long it has waited." },
    ],
    skip: ["asChild"],
    override: { decidedBy: { default: "you" } },
    stageClassName: w36,
    code: (attrs, v) =>
      `<${tag("Approval", strip(attrs, "title", "description", "details", "approveLabel", "waiting", "status"), `status="${text(v.status) || "pending"}"`, v.waiting ? "requestedAt={askedAt}" : "", v.status && v.status !== "pending" ? "decidedAt={answeredAt}" : "", "onDecision={answer}")}>\n  <ApprovalHeader />\n  <ApprovalTitle>${text(v.title)}</ApprovalTitle>${v.description ? `\n  <ApprovalDescription>${text(v.description)}</ApprovalDescription>` : ""}${v.details ? '\n  <ApprovalDetails label="Show changes" openLabel="Hide changes">\n    <DiffView file="src/session.ts" lines={diff} />\n  </ApprovalDetails>' : ""}\n  <ApprovalActions>\n    <ApprovalApprove>${text(v.approveLabel)}</ApprovalApprove>\n    <ApprovalReject />\n  </ApprovalActions>\n</Approval>`,
  },
  "audit-log": {
    render: (p) => <AuditLog {...pick(p, "count", "title")} title={opt(p.title)} entries={auditEntries.slice(0, clamp(p.count, 7, 1, auditEntries.length))} />,
    extra: [
      { name: "title", kind: "text", default: "Audit log", description: "Heading. Empty uses the default." },
      count(7, auditEntries.length, "Number of entries"),
    ],
    stageClassName: medium,
    code: (attrs) => `<${tag("AuditLog", "entries={entries}", strip(attrs, "count"))} />`,
  },
  "change-review": {
    render: (p) => (
      <ChangeReview
        {...pick(p, "count", "title", "decided")}
        title={opt(p.title)}
        files={changeSet.slice(0, clamp(p.count, 3, 1, changeSet.length))}
        defaultDecisions={p.decided ? decisions : undefined}
        onApply={noop}
      />
    ),
    extra: [
      { name: "title", kind: "text", default: "Proposed changes", description: "Heading." },
      { name: "decided", kind: "boolean", default: true, description: "defaultDecisions: three hunks accepted, one rejected." },
      count(3, changeSet.length, "Number of files"),
    ],
    stageClassName: wide,
    code: (attrs, v) => `<${tag("ChangeReview", "files={files}", strip(attrs, "count", "decided"), v.decided ? "defaultDecisions={decisions}" : "", "onApply={apply}")} />`,
  },
  "comment-composer-lite": {
    render: (p) => (
      <CommentComposerLite
        {...pick(p, "withMentions", "cancel")}
        label={opt(p.label)}
        placeholder={opt(p.placeholder)}
        submitLabel={opt(p.submitLabel)}
        mentions={p.withMentions ? mentions.slice(0, 1) : undefined}
        onSubmit={() => wait(500)}
        onCancel={p.cancel ? noop : undefined}
      />
    ),
    extra: [
      { name: "label", kind: "text", default: "Comment", description: "Accessible name of the field." },
      { name: "placeholder", kind: "text", default: "Add a comment… Type @ to mention", description: "Placeholder." },
      { name: "submitLabel", kind: "text", default: "Comment", description: "Submit button text." },
      { name: "disabled", kind: "boolean", default: false, description: "Read-only, no submit." },
      { name: "withMentions", kind: "boolean", default: true, description: "mentions: @ opens the people picker." },
      { name: "cancel", kind: "boolean", default: false, description: "onCancel: shows a Cancel button." },
    ],
    nodes: {
      avatar: (
        <Avatar>
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
      ),
    },
    nodeCode: { avatar: "<Avatar><AvatarFallback>AL</AvatarFallback></Avatar>" },
    override: { characterLimit: { default: "1000" } },
    stageClassName: w36,
    code: (attrs, v) =>
      `<${tag("CommentComposerLite", strip(attrs, "withMentions", "cancel"), v.withMentions ? "mentions={mentions}" : "", "onSubmit={post}", v.cancel ? "onCancel={close}" : "")} />`,
  },
  confidence: {
    render: (p) => (
      <Confidence
        {...pick(p, "reason", "calibrated", "label", "level")}
        level={lit<ConfidenceLevel>(p.level) ?? "medium"}
        reason={opt(p.reason)}
        label={opt(p.label)}
        calibrated={p.calibrated ? { probability: 0.74, basis: "on 1,204 past answers about public subsidies" } : undefined}
      />
    ),
    extra: [
      { name: "reason", kind: "text", default: "France's income caps changed in January; two of five sources still quote the old table.", description: "Why. Empty leaves it out." },
      { name: "label", kind: "text", default: "", description: "Replaces the level word." },
      { name: "calibrated", kind: "boolean", default: false, description: "A measured probability and its basis." },
    ],
    stageClassName: w32,
    code: (attrs, v) =>
      `<${tag("Confidence", strip(attrs, "calibrated"), v.calibrated ? 'calibrated={{ probability: 0.74, basis: "on 1,204 past answers about public subsidies" }}' : "")} />`,
  },
  "cover-image-picker": {
    render: (p) => (
      <CoverImagePicker
        {...pick(p, "picked", "browse", "ratio")}
        ratio={typeof p.ratio === "number" && p.ratio > 0 ? p.ratio : undefined}
        defaultValue={
          p.picked ? { src: photo("cover-harbour", 1600, 900), alt: "Boats in the harbour at dawn", focalX: 0.35, focalY: 0.45, credit: "Photo: Chen Wei" } : null
        }
        onUpload={fakeUpload}
        onBrowse={p.browse ? noop : undefined}
      />
    ),
    extra: [
      { name: "picked", kind: "boolean", default: true, description: "Start with an image (defaultValue)." },
      { name: "cropPreviews", kind: "boolean", default: true, description: "Previews of how the focal point crops." },
      { name: "showCaption", kind: "boolean", default: true, description: "Alt text, caption and credit fields." },
      { name: "browse", kind: "boolean", default: true, description: "onBrowse: a button to pick from the library." },
      { name: "disabled", kind: "boolean", default: false, description: "No changes." },
    ],
    stageClassName: w40,
    code: (attrs, v) =>
      `<${tag("CoverImagePicker", strip(attrs, "picked", "browse"), v.picked ? "defaultValue={cover}" : "", "onUpload={upload}", v.browse ? "onBrowse={openLibrary}" : "")} />`,
  },
  "diff-view": {
    render: (p) => <DiffView {...pick(p, "file", "scrollLabel")} file={opt(p.file)} scrollLabel={opt(p.scrollLabel)} lines={diffLines} />,
    override: { file: { default: "src/session.ts" } },
    stageClassName: w40,
    code: (attrs) => `<${tag("DiffView", attrs, "lines={parseUnifiedDiff(patch)}")} />`,
  },
  // Opens on a text selection: the stage selects a few words after mount.
  "editor-bubble-menu": {
    render: (p) => <BubbleMenuStage {...p} />,
    extra: [{ name: "comment", kind: "boolean", default: false, description: "children: an extra Comment button." }],
    skip: ["children"],
    stageClassName: w36,
    code: (attrs, v) => {
      const menu = tag("EditorBubbleMenu", strip(attrs, "comment"));
      return `<EditorRoot editor={editor}>\n  <EditorSurface />\n  ${v.comment ? `<${menu}>\n    <ToolbarButton aria-label="Comment"><MessageSquare /></ToolbarButton>\n  </EditorBubbleMenu>` : `<${menu} />`}\n</EditorRoot>`;
    },
  },
  "editor-image-block": {
    render: (p) => {
      const state = text(p.state);
      return (
        <EditorImageBlock
          {...pick(p, "state", "size", "align", "caption", "alt", "decorative")}
          attrs={{
            src: state === "empty" || state === "uploading" || state === "error" ? null : posterImage,
            alt: text(p.alt),
            caption: text(p.caption),
            size: lit<"small" | "medium" | "large">(p.size) ?? "large",
            align: lit<"left" | "center" | "right">(p.align) ?? "center",
            decorative: p.decorative === true,
          }}
          previewSrc={state === "uploading" || state === "error" ? photo("upload", 1200, 500) : undefined}
          progress={state === "uploading" ? 0.62 : undefined}
          error={state === "error" ? "The upload failed. Check your connection." : undefined}
          onRetry={noop}
          onChange={noop}
          onRemove={noop}
          onPickFile={noop}
        />
      );
    },
    extra: [
      { name: "state", kind: "select", options: ["image", "uploading", "error", "empty"], default: "image", description: "An image, an upload in progress, a failed upload, or no image yet." },
      { name: "caption", kind: "text", default: "Morning light over the harbour", description: "attrs.caption." },
      { name: "alt", kind: "text", default: "", description: "attrs.alt. Empty shows the missing-alt hint." },
      { name: "decorative", kind: "boolean", default: false, description: "attrs.decorative: no alt text needed." },
      { name: "editable", kind: "boolean", default: true, description: "Shows the editing controls." },
      { name: "selected", kind: "boolean", default: false, description: "Selected in the editor." },
    ],
    override: { size: { default: "medium" } },
    stageClassName: w40,
    code: (attrs, v) => {
      const a = `attrs={{ src, alt: ${JSON.stringify(text(v.alt))}, caption: ${JSON.stringify(text(v.caption))}, size: "${text(v.size) || "large"}", align: "${text(v.align) || "center"}", decorative: ${v.decorative === true} }}`;
      const s = text(v.state);
      return `<${tag(
        "EditorImageBlock",
        a,
        strip(attrs, "state", "size", "align", "caption", "alt", "decorative"),
        s === "uploading" ? "previewSrc={preview} progress={0.62}" : "",
        s === "error" ? 'previewSrc={preview} error="The upload failed. Check your connection." onRetry={retry}' : "",
        "onChange={update}",
      )} />`;
    },
  },
  "editor-outline": {
    render: (p) => <EditorOutline {...pick(p, "skipped", "title")} title={text(p.title) || null} headings={p.skipped ? skippedOutline : outline} onNavigate={noop} />,
    extra: [
      { name: "title", kind: "text", default: "Outline", description: "Heading. Empty hides it (null)." },
      { name: "skipped", kind: "boolean", default: true, description: "A heading that skips a level (h2 → h4)." },
    ],
    stageClassName: w18,
    code: (attrs) => `<${tag("EditorOutline", strip(attrs, "skipped"), "headings={headings}", "onNavigate={scrollTo}")} />`,
  },
  "editor-toolbar": {
    render: (p) => <ToolbarStage {...p} />,
    extra: [
      { name: "groups", kind: "select", options: ["default", "custom"], default: "default", description: "The default groups, or a custom set with a Callout command." },
      { name: "end", kind: "boolean", default: true, description: "end: a SaveStatus after the buttons." },
    ],
    stageClassName: medium,
    code: (attrs, v) =>
      `<EditorRoot editor={editor}>\n  <${tag("EditorToolbar", strip(attrs, "groups", "end"), v.groups === "custom" ? "groups={groups}" : "", v.end ? 'end={<SaveStatus status="saved" />}' : "")} />\n  <EditorSurface />\n</EditorRoot>`,
  },
  // The video sample stays behind its consent placeholder, so no third-party frame loads.
  "embed-block": {
    render: (p) => {
      const sample = text(p.sample);
      return (
        <EmbedBlock
          {...pick(p, "sample")}
          url={sample === "video" ? "https://www.youtube.com/watch?v=jNQXAC9IVRw" : sample === "bookmark" ? "https://paper.blog/2026/build-time" : null}
          metadata={
            sample === "video"
              ? { title: "Me at the zoo", thumbnail: photo("zoo", 1280, 720) }
              : sample === "bookmark"
                ? { title: "How we cut our build time in half", description: "Three changes to caching and one to the test runner.", siteName: "Paper", thumbnail: photo("build", 600, 400) }
                : undefined
          }
          onUrlChange={noop}
          onRemove={noop}
        />
      );
    },
    extra: [
      { name: "sample", kind: "select", options: ["video", "bookmark", "empty"], default: "video", description: "A video (consent placeholder), a link card, or no URL yet." },
      { name: "editable", kind: "boolean", default: true, description: "Shows the URL field and editing controls." },
      { name: "selected", kind: "boolean", default: false, description: "Selected in the editor." },
      { name: "loading", kind: "boolean", default: false, description: "Waiting for the resolver." },
    ],
    skip: ["consent"],
    stageClassName: w40,
    code: (attrs, v) => {
      const s = text(v.sample);
      const url = s === "video" ? 'url="https://www.youtube.com/watch?v=jNQXAC9IVRw"' : s === "bookmark" ? 'url="https://paper.blog/2026/build-time" metadata={metadata}' : "url={null}";
      return `<${tag("EmbedBlock", url, strip(attrs, "sample", "editable"), v.editable ? "editable" : "", "onUrlChange={setUrl}")} />`;
    },
  },
  "error-recovery": {
    render: (p) => (
      <ErrorRecovery {...pick(p, "title", "header", "cause", "attempts", "retryWithChanges", "handover", "status")} status={lit<ErrorRecoveryStatus>(p.status)}>
        <ErrorRecoveryHeader>{p.header ? "after 2 min 10 s" : null}</ErrorRecoveryHeader>
        <ErrorRecoveryTitle>{text(p.title)}</ErrorRecoveryTitle>
        {p.cause ? (
          <ErrorRecoveryCause error="POST /checkout/pay → 504 Gateway Timeout (officesupply.example)">
            The supplier&apos;s payment page timed out three times. Your card was not charged.
          </ErrorRecoveryCause>
        ) : null}
        {p.attempts ? (
          <ErrorRecoveryAttempts
            attempts={[
              { label: "Submitted the payment form", duration: 30_000, detail: "504 after 30 s" },
              { label: "Waited a minute and submitted again", duration: 61_000, detail: "504 after 30 s" },
              { label: "Checked the store's status page", status: "success", duration: 2_100, detail: "No incident reported" },
            ]}
          />
        ) : null}
        <ErrorRecoveryActions>
          <ErrorRecoveryRetry onClick={noop} />
          {p.retryWithChanges ? <ErrorRecoveryRetryWithChanges placeholder="E.g. order from Paperline instead" onSubmit={noop} /> : null}
          {p.handover ? <ErrorRecoveryHandover onClick={noop} /> : null}
        </ErrorRecoveryActions>
      </ErrorRecovery>
    ),
    extra: [
      { name: "title", kind: "text", default: "The order was not placed", description: "ErrorRecoveryTitle." },
      { name: "header", kind: "boolean", default: true, description: "ErrorRecoveryHeader text: how long it ran." },
      { name: "cause", kind: "boolean", default: true, description: "ErrorRecoveryCause with the raw error." },
      { name: "attempts", kind: "boolean", default: true, description: "ErrorRecoveryAttempts: what was tried." },
      { name: "retryWithChanges", kind: "boolean", default: true, description: "ErrorRecoveryRetryWithChanges." },
      { name: "handover", kind: "boolean", default: true, description: "ErrorRecoveryHandover." },
    ],
    stageClassName: w36,
    code: (attrs, v) =>
      `<${tag("ErrorRecovery", strip(attrs, "title", "header", "cause", "attempts", "retryWithChanges", "handover"))}>\n  <ErrorRecoveryHeader${v.header ? ">after 2 min 10 s</ErrorRecoveryHeader>" : " />"}\n  <ErrorRecoveryTitle>${text(v.title)}</ErrorRecoveryTitle>${v.cause ? '\n  <ErrorRecoveryCause error="POST /checkout/pay → 504 Gateway Timeout">…</ErrorRecoveryCause>' : ""}${v.attempts ? "\n  <ErrorRecoveryAttempts attempts={attempts} />" : ""}\n  <ErrorRecoveryActions>\n    <ErrorRecoveryRetry onClick={retry} />${v.retryWithChanges ? "\n    <ErrorRecoveryRetryWithChanges onSubmit={retryWith} />" : ""}${v.handover ? "\n    <ErrorRecoveryHandover onClick={handOver} />" : ""}\n  </ErrorRecoveryActions>\n</ErrorRecovery>`,
  },
  handoff: {
    render: (p) => <HandoffStage {...p} />,
    extra: [
      { name: "reason", kind: "boolean", default: true, description: "reason: a sample line for each state." },
      { name: "since", kind: "boolean", default: true, description: "since: a timer for the current state." },
    ],
    nodes: { icon: <Bot /> },
    nodeCode: { icon: "<Bot />" },
    override: { agentName: { default: "Shopper" } },
    stageClassName: w42,
    code: (attrs, v) =>
      `<${tag("Handoff", strip(attrs, "reason", "since"), v.reason ? `reason=${JSON.stringify(handoffReasons[lit<HandoffState>(v.state) ?? "agent"])}` : "", v.since ? "since={since}" : "", "onTakeOver={takeOver}", "onGiveBack={giveBack}")} />`,
  },
  // onSubmit only hands the payload back: nothing calls the network.
  "human-call-composer": {
    render: (p) => <HumanCallComposer {...pick(p, "draft", "submitLabel")} submitLabel={opt(p.submitLabel)} defaultValue={p.draft ? orderCall : undefined} metadata={{ order: "PO-2291" }} onSubmit={noop} />,
    extra: [{ name: "draft", kind: "boolean", default: true, description: "defaultValue: a call the agent drafted." }],
    override: { maxCharacters: { default: "500" } },
    stageClassName: w36,
    code: (attrs, v) => `<${tag("HumanCallComposer", strip(attrs, "draft"), v.draft ? "defaultValue={draft}" : "", "onSubmit={send}")} />`,
  },
  "human-call": {
    render: (p) => <HumanCallStage {...p} />,
    extra: [{ name: "withOptions", kind: "boolean", default: true, description: "options: the answers offered (questions only)." }],
    override: {
      status: { default: "in_progress" },
      to: { default: "+34600111412" },
      recipientName: { default: "Marta Ruiz" },
      message: { default: orderCall.message },
      attempt: { default: "1" },
      maxAttempts: { default: "3" },
      callId: { default: "call_x9f2k" },
    },
    stageClassName: w36,
    code: (attrs, v) =>
      `<${tag(
        "HumanCall",
        strip(attrs, "withOptions"),
        v.withOptions && v.variant !== "notification" ? "options={options}" : "",
        v.status === "answered" && v.variant !== "notification" ? 'optionId="approve" optionLabel="Approve" answerMethod="voice" transcript="yes, go ahead"' : "",
        "onCancel={cancel}",
        "onRetry={retry}",
      )} />`,
  },
  interrupt: {
    render: (p) => <InterruptStage {...p} />,
    extra: [
      { name: "activity", kind: "text", default: "Filling in the delivery address", description: "What the agent is doing now." },
      { name: "timer", kind: "boolean", default: true, description: "startedAt: how long it has run." },
      { name: "steer", kind: "boolean", default: true, description: "onSteer: a field to send a new instruction." },
    ],
    override: { duration: { default: "134000" }, escapeAction: { default: "none", description: "Escape anywhere on the page stops or pauses. Off here so Escape still closes the playground." } },
    stageClassName: w36,
    code: (attrs, v) =>
      `<${tag("Interrupt", strip(attrs, "steer", "timer"), v.timer ? "startedAt={startedAt}" : "", "onStop={stop}", "onPause={pause}", "onResume={resume}", v.steer ? "onSteer={steer}" : "")} />`,
  },
  "link-editor": {
    render: (p) => (
      <div className="rounded-2xl border border-border bg-popover p-4 shadow-sm">
        <LinkEditor
          {...pick(p, "url", "linkText", "newTab", "remove", "suggestions")}
          defaultValue={{ url: text(p.url), text: text(p.linkText), newTab: p.newTab === true }}
          searchLinks={
            p.suggestions ? (q) => pages.filter((x) => x.label.toLowerCase().includes(q.toLowerCase())).map((x) => ({ title: x.label, url: x.description ?? "", icon: x.icon })) : undefined
          }
          onSubmit={noop}
          onRemove={p.remove ? noop : undefined}
          onCancel={noop}
        />
      </div>
    ),
    extra: [
      { name: "url", kind: "text", default: "https://kairos.miquelgomis.es/docs", description: "defaultValue.url." },
      { name: "linkText", kind: "text", default: "Kairos docs", description: "defaultValue.text." },
      { name: "newTab", kind: "boolean", default: true, description: "defaultValue.newTab." },
      { name: "remove", kind: "boolean", default: true, description: "onRemove: a Remove link button." },
      { name: "suggestions", kind: "boolean", default: true, description: "searchLinks: suggests pages while typing." },
    ],
    stageClassName: w28,
    code: (attrs, v) =>
      `<${tag(
        "LinkEditor",
        `defaultValue={{ url: ${JSON.stringify(text(v.url))}, text: ${JSON.stringify(text(v.linkText))}, newTab: ${v.newTab === true} }}`,
        strip(attrs, "url", "linkText", "newTab", "remove", "suggestions"),
        v.suggestions ? "searchLinks={searchPages}" : "",
        "onSubmit={setLink}",
        v.remove ? "onRemove={unlink}" : "",
        "onCancel={close}",
      )} />`,
  },
  "markdown-editor": {
    render: (p) => (
      <MarkdownEditor
        {...pick(p, "defaultView", "label", "placeholder")}
        label={opt(p.label)}
        placeholder={opt(p.placeholder)}
        defaultView={lit<"write" | "preview" | "split">(p.defaultView)}
        defaultValue={
          "## 2.4.0\n\n### Fixed\n\n- Export to **CSV** works again\n- Dates follow your locale\n\n### New\n\n1. Scheduled posts\n2. [Revision history](https://kairos.miquelgomis.es)\n\n- [x] Ship it\n- [ ] Write the email"
        }
        maxHeight="20rem"
      />
    ),
    extra: [
      { name: "label", kind: "text", default: "Changelog entry", description: "Accessible name." },
      { name: "placeholder", kind: "text", default: "Write in Markdown", description: "Placeholder." },
      { name: "defaultView", kind: "select", options: ["write", "preview", "split"], default: "split", description: "Starting view (view / onViewChange to control it)." },
      { name: "readOnly", kind: "boolean", default: false, description: "No editing." },
      { name: "disabled", kind: "boolean", default: false, description: "Disabled." },
    ],
    skip: ["view"],
    override: { characterLimit: { default: "2000" } },
    stageClassName: wide,
    code: (attrs) => `<${tag("MarkdownEditor", attrs, "defaultValue={markdown}")} />`,
  },
  "mention-picker": {
    render: (p) => {
      const kind = p.kind === "page" ? "page" : "person";
      const all = kind === "page" ? pages : people;
      return (
        <MentionPicker
          {...pick(p, "count", "label", "query", "empty", "kind")}
          className="max-w-full"
          kind={kind}
          label={opt(p.label)}
          query={opt(p.query)}
          items={p.empty ? [] : all.slice(0, clamp(p.count, all.length, 1, all.length))}
          activeIndex={0}
          onSelect={noop}
        />
      );
    },
    extra: [
      { name: "label", kind: "text", default: "People", description: "Group heading." },
      { name: "query", kind: "text", default: "", description: "What follows @ (shown in the empty state)." },
      count(4, 4, "Number of items"),
      { name: "loading", kind: "boolean", default: false, description: "Waiting for results." },
      { name: "empty", kind: "boolean", default: false, description: "No matches." },
    ],
    stageClassName: w20,
    code: (attrs, v) => `<${tag("MentionPicker", strip(attrs, "count", "empty"), v.empty ? "items={[]}" : v.kind === "page" ? "items={pages}" : "items={people}", "onSelect={insert}")} />`,
  },
  "permission-request": {
    render: (p) => <PermissionStage {...p} />,
    extra: [
      { name: "title", kind: "text", default: "Let the agent reach registry.npmjs.org?", description: "PermissionRequestTitle." },
      { name: "description", kind: "text", default: "To install the two packages in the plan. No other domains.", description: "PermissionRequestDescription. Empty leaves it out." },
      { name: "scope", kind: "boolean", default: true, description: "PermissionScope: what exactly is allowed." },
      { name: "duration", kind: "boolean", default: true, description: "PermissionDuration: once, this session, always." },
      { name: "grants", kind: "select", options: ["all", "once"], default: "all", description: "grants: every duration, or once only." },
      { name: "allowLabel", kind: "text", default: "", description: "PermissionRequestActions allowLabel." },
      { name: "denyLabel", kind: "text", default: "", description: "PermissionRequestActions denyLabel." },
      { name: "waiting", kind: "boolean", default: true, description: "requestedAt: the header counts how long it has waited." },
    ],
    stageClassName: w36,
    code: (attrs, v) =>
      `<${tag("PermissionRequest", strip(attrs, "title", "description", "scope", "duration", "grants", "allowLabel", "denyLabel", "waiting", "status"), `status="${text(v.status) || "pending"}"`, v.grants === "once" ? 'grants={["once"]}' : "", v.waiting ? "requestedAt={askedAt}" : "", "onDecision={answer}")}>\n  <PermissionRequestHeader />\n  <PermissionRequestTitle>${text(v.title)}</PermissionRequestTitle>${v.description ? `\n  <PermissionRequestDescription>${text(v.description)}</PermissionRequestDescription>` : ""}${v.scope ? '\n  <PermissionScope>\n    <PermissionScopeItem label="Domain">registry.npmjs.org</PermissionScopeItem>\n    <PermissionScopeItem label="Methods">GET only</PermissionScopeItem>\n  </PermissionScope>' : ""}${v.duration ? "\n  <PermissionDuration />" : ""}\n  <${tag("PermissionRequestActions", str("allowLabel", v.allowLabel), str("denyLabel", v.denyLabel))} />\n</PermissionRequest>`,
  },
  "plan-review": {
    render: (p) => (
      <PlanReview
        {...pick(p, "count", "title", "description", "status", "approveLabel", "decidedBy")}
        status={lit<PlanReviewStatus>(p.status)}
        title={opt(p.title)}
        description={opt(p.description)}
        approveLabel={opt(p.approveLabel)}
        decidedBy={opt(p.decidedBy)}
        steps={planSteps.slice(0, clamp(p.count, 5, 1, planSteps.length))}
        onApprove={noop}
        onReject={noop}
      />
    ),
    extra: [
      { name: "title", kind: "text", default: "Restock the office for March", description: "Heading." },
      { name: "description", kind: "text", default: "Based on last quarter's orders. Nothing is bought until you approve the final step.", description: "Below the heading. Empty leaves it out." },
      count(5, planSteps.length, "Number of steps"),
    ],
    stageClassName: w36,
    code: (attrs) => `<${tag("PlanReview", strip(attrs, "count"), "steps={steps}", "onApprove={run}", "onReject={discard}")} />`,
  },
  "post-settings-panel": {
    render: (p) => (
      <div className="rounded-2xl border border-border bg-card px-5 py-2">
        <PostSettingsPanel
          {...pick(p, "postTitle", "categories", "authors", "allOpen")}
          defaultValue={{ tags: ["engineering"], excerpt: "Three changes to caching and one to our test runner." }}
          postTitle={opt(p.postTitle)}
          siteUrl="https://paper.blog"
          siteName="Paper"
          tagTerms={topTags}
          categoryTerms={p.categories ? categoryTerms : undefined}
          onCreateTag={(label) => ({ id: label.toLowerCase(), label })}
          onCoverUpload={fakeUpload}
          authors={
            p.authors
              ? [
                  { id: "ana", name: "Ana López", role: "Editor" },
                  { id: "ben", name: "Ben Okafor", role: "Staff writer" },
                ]
              : undefined
          }
          defaultOpen={p.allOpen ? ["general", "cover", "taxonomy", "authors", "seo", "advanced"] : undefined}
        />
      </div>
    ),
    extra: [
      { name: "postTitle", kind: "text", default: "How we cut our build time in half", description: "Fills the slug and SEO previews." },
      { name: "categories", kind: "boolean", default: true, description: "categoryTerms: a categories picker." },
      { name: "authors", kind: "boolean", default: true, description: "authors: an authors picker." },
      { name: "allOpen", kind: "boolean", default: false, description: "defaultOpen: every section open." },
    ],
    stageClassName: w28,
    code: (attrs, v) =>
      `<${tag(
        "PostSettingsPanel",
        'siteUrl="https://paper.blog"',
        str("postTitle", v.postTitle),
        strip(attrs, "postTitle", "categories", "authors", "allOpen"),
        "tagTerms={tags}",
        v.categories ? "categoryTerms={categories}" : "",
        v.authors ? "authors={authors}" : "",
        v.allOpen ? "defaultOpen={allSections}" : "",
        "onValueChange={save}",
      )} />`,
  },
  "post-status-badge": {
    render: (p) => (
      <PostStatusBadge
        {...pick(p, "withDate", "status", "visibility", "label")}
        status={lit<"draft" | "scheduled" | "published" | "archived">(p.status) ?? "draft"}
        visibility={lit<"public" | "members" | "paid" | "private">(p.visibility)}
        label={opt(p.label)}
        date={p.withDate ? (p.status === "scheduled" ? Date.UTC(2026, 11, 19, 9, 0) : Date.UTC(2026, 11, 14, 9, 0)) : undefined}
      />
    ),
    extra: [{ name: "withDate", kind: "boolean", default: true, description: "date: when it was or will be published." }],
    nodes: { icon: <Sparkles /> },
    nodeCode: { icon: "<Sparkles />" },
    override: { status: { default: "scheduled" } },
    code: (attrs, v) => `<${tag("PostStatusBadge", strip(attrs, "withDate"), v.withDate ? "date={publishAt}" : "")} />`,
  },
  "publish-panel": {
    render: (p) => (
      <div className="rounded-2xl border border-border bg-card p-5">
        <PublishPanel
          {...pick(p, "postTitle", "segments", "preview", "cancel", "status", "siteUrl")}
          status={lit<"draft" | "scheduled" | "published">(p.status)}
          siteUrl={text(p.siteUrl) || "https://paper.blog"}
          postTitle={opt(p.postTitle)}
          previewUrl={p.preview ? "#preview" : undefined}
          defaultValue={{ slug: "build-time" }}
          segments={
            p.segments
              ? [
                  { value: "all", label: "All subscribers", count: 12480 },
                  { value: "paid", label: "Paid subscribers", count: 1904 },
                  { value: "free", label: "Free subscribers", count: 10576 },
                ]
              : undefined
          }
          onPublish={() => wait(1200)}
          onCancel={p.cancel ? noop : undefined}
        />
      </div>
    ),
    extra: [
      { name: "postTitle", kind: "text", default: "How we cut our build time in half", description: "Shown in the summary." },
      { name: "segments", kind: "boolean", default: true, description: "segments: who gets the email." },
      { name: "preview", kind: "boolean", default: true, description: "previewUrl: a Preview link." },
      { name: "cancel", kind: "boolean", default: true, description: "onCancel: a Cancel button." },
    ],
    override: { siteUrl: { default: "https://paper.blog" } },
    stageClassName: w28,
    code: (attrs, v) =>
      `<${tag("PublishPanel", strip(attrs, "postTitle", "segments", "preview", "cancel"), str("postTitle", v.postTitle), v.preview ? 'previewUrl="/preview/build-time"' : "", v.segments ? "segments={segments}" : "", "onPublish={publish}", v.cancel ? "onCancel={close}" : "")} />`,
  },
  "revision-history": {
    render: (p) => (
      <RevisionHistory
        {...pick(p, "selected", "restore")}
        revisions={revisions}
        current={revisions[0]!.content}
        defaultSelectedId={text(p.selected) || undefined}
        onRestore={p.restore ? () => wait(600) : undefined}
      />
    ),
    extra: [
      { name: "selected", kind: "select", options: ["r4", "r3", "r2", "r1"], default: "r3", description: "defaultSelectedId: the revision compared with now." },
      { name: "restore", kind: "boolean", default: true, description: "onRestore: a Restore button." },
    ],
    skip: ["current"],
    stageClassName: wide,
    code: (attrs, v) => `<${tag("RevisionHistory", "revisions={revisions}", "current={text}", `defaultSelectedId="${text(v.selected)}"`, strip(attrs, "selected", "restore"), v.restore ? "onRestore={restore}" : "")} />`,
  },
  "rich-text-editor": {
    render: (p) => (
      <RichTextEditor
        {...pick(p, "content", "toolbar", "bubbleMenu", "footer", "slashCommands", "withMentions", "label", "placeholder", "variant")}
        variant={lit<"outline" | "plain">(p.variant)}
        label={opt(p.label)}
        placeholder={opt(p.placeholder)}
        defaultValue={p.content ? sampleHtml : undefined}
        toolbar={p.toolbar === true}
        bubbleMenu={p.bubbleMenu === true}
        footer={p.footer === true}
        slashCommands={p.slashCommands === true}
        mentions={p.withMentions ? mentions : undefined}
        onImageUpload={fakeUpload}
        maxHeight="22rem"
      />
    ),
    extra: [
      { name: "content", kind: "boolean", default: true, description: "defaultValue: a sample post. Off shows the placeholder." },
      { name: "toolbar", kind: "boolean", default: true, description: "The toolbar above the text." },
      { name: "bubbleMenu", kind: "boolean", default: true, description: "Formatting popup over a selection." },
      { name: "footer", kind: "boolean", default: true, description: "Word count and limit." },
      { name: "slashCommands", kind: "boolean", default: true, description: "/ opens the block menu." },
      { name: "withMentions", kind: "boolean", default: true, description: "mentions: @ for people, # for pages." },
    ],
    skip: ["format"],
    override: {
      label: { default: "Post body" },
      placeholder: { default: "Start with the story" },
      characterLimit: { default: "5000" },
    },
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag(
        "RichTextEditor",
        strip(attrs, "content", "toolbar", "bubbleMenu", "footer", "slashCommands", "withMentions"),
        v.content ? "defaultValue={html}" : "",
        v.toolbar ? "" : "toolbar={false}",
        v.bubbleMenu ? "" : "bubbleMenu={false}",
        v.footer ? "" : "footer={false}",
        v.slashCommands ? "" : "slashCommands={false}",
        v.withMentions ? "mentions={mentions}" : "",
        "onImageUpload={upload}",
      )} />`,
  },
  "save-status": {
    render: (p) => <SaveStatusStage {...p} />,
    extra: [{ name: "withTime", kind: "boolean", default: true, description: "savedAt: when it last saved." }],
    code: (attrs, v) => `<${tag("SaveStatus", strip(attrs, "withTime"), v.withTime ? "savedAt={savedAt}" : "", "onRetry={save}", "onResolve={openConflict}")} />`,
  },
  "seo-preview": {
    render: (p) => (
      <SeoPreview
        {...pick(p, "title", "description", "url", "siteName", "image", "withDate", "show")}
        show={lit<"both" | "search" | "social">(p.show)}
        title={text(p.title)}
        description={text(p.description)}
        url={text(p.url)}
        siteName={opt(p.siteName)}
        image={p.image ? photo("seo-card", 1200, 630) : null}
        date={p.withDate ? Date.UTC(2026, 11, 2) : null}
      />
    ),
    extra: [
      { name: "title", kind: "text", default: "How we cut our build time in half", description: "Meta title." },
      {
        name: "description",
        kind: "text",
        default: "Three changes to caching and one to our test runner took CI from 14 to 6 minutes. Here is what we changed and what we would do again.",
        description: "Meta description.",
      },
      { name: "url", kind: "text", default: "https://paper.blog/2026/build-time", description: "Page address." },
      { name: "siteName", kind: "text", default: "Paper", description: "Site name." },
      { name: "image", kind: "boolean", default: true, description: "Social card image." },
      { name: "withDate", kind: "boolean", default: true, description: "date: shown in the search result." },
    ],
    stageClassName: w40,
    code: (attrs, v) => `<${tag("SeoPreview", strip(attrs, "image", "withDate"), v.image ? "image={ogImage}" : "", v.withDate ? "date={publishedAt}" : "")} />`,
  },
  "slash-command-menu": {
    render: (p) => {
      const custom: SlashCommandItem = { id: "ai", label: "Draft with AI", description: "Write a first pass from notes", group: "Assist", icon: <Sparkles />, run: noop };
      const all = [...defaultSlashCommandItems(defaultEditorFeatures), ...(p.custom ? [custom] : [])];
      const query = text(p.query);
      return <SlashCommandMenu className="w-full" items={filterSlashCommandItems(all, query)} query={query} activeIndex={0} onSelect={noop} />;
    },
    extra: [
      { name: "query", kind: "text", default: "", description: "What follows “/”: filters the items." },
      { name: "custom", kind: "boolean", default: true, description: "A custom item in its own group." },
    ],
    skip: ["char"],
    stageClassName: w20,
    code: (_a, v) =>
      `<${tag("SlashCommandMenu", v.custom ? "items={filterSlashCommandItems([...defaultItems, draftWithAi], query)}" : "items={filterSlashCommandItems(defaultItems, query)}", str("query", v.query), "onSelect={run}")} />`,
  },
  "taxonomy-picker": {
    render: (p) => {
      const categories = p.kind === "category";
      return (
        <TaxonomyPicker
          {...pick(p, "kind", "creatable", "picked", "max")}
          aria-label={categories ? "Categories" : "Tags"}
          terms={categories ? categoryTerms : topTags}
          kind={categories ? "category" : undefined}
          kindPlural={categories ? "categories" : undefined}
          defaultValue={p.picked ? (categories ? ["billing"] : ["engineering", "release-notes"]) : []}
          onCreate={p.creatable ? (label) => ({ id: label.toLowerCase().replace(/\s+/g, "-"), label }) : undefined}
          max={typeof p.max === "number" && p.max > 0 ? p.max : undefined}
        />
      );
    },
    extra: [
      { name: "kind", kind: "select", options: ["tag", "category"], default: "tag", description: "Flat tags, or nested categories (kind / kindPlural)." },
      { name: "picked", kind: "boolean", default: true, description: "defaultValue: some terms already chosen." },
      { name: "creatable", kind: "boolean", default: true, description: "onCreate: new terms from the search text." },
      { name: "disabled", kind: "boolean", default: false, description: "No changes." },
    ],
    skip: ["name"],
    stageClassName: w28,
    code: (attrs, v) =>
      `<${tag("TaxonomyPicker", v.kind === "category" ? 'terms={categories} kind="category" kindPlural="categories"' : "terms={tags}", strip(attrs, "kind", "picked", "creatable"), v.picked ? "defaultValue={chosen}" : "", v.creatable ? "onCreate={createTerm}" : "")} />`,
  },
  "word-count": {
    render: (p) => {
      const show = (["words", "characters", "readingTime"] as const).filter((k) => p[k] !== false);
      return (
        <WordCount
          {...pick(p, "words", "characters", "readingTime", "variant", "text")}
          variant={lit<"inline" | "detailed">(p.variant)}
          text={text(p.text)}
          show={show.length ? show : undefined}
        />
      );
    },
    extra: [
      { name: "words", kind: "boolean", default: true, description: "show: words." },
      { name: "characters", kind: "boolean", default: true, description: "show: characters." },
      { name: "readingTime", kind: "boolean", default: true, description: "show: reading time." },
    ],
    override: { text: { default: sampleWords }, limit: { default: "160" } },
    stageClassName: w28,
    code: (attrs, v) => {
      const show = ["words", "characters", "readingTime"].filter((k) => v[k] !== false);
      return `<${tag("WordCount", strip(attrs, "words", "characters", "readingTime"), show.length < 3 && show.length ? `show={${JSON.stringify(show)}}` : "")} />`;
    },
  },
};
