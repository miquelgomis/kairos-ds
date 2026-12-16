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
  Attachment,
  Attachments,
  Badge,
  Button,
  ChatWidget,
  ChatWidgetTrigger,
  Checkpoint,
  Citation,
  ContextWindow,
  Conversation,
  ConversationContent,
  ConversationEmpty,
  ConversationScrollButton,
  Elapsed,
  Feedback,
  Message,
  MessageActions,
  MessageAttachments,
  MessageAuthor,
  MessageBranch,
  MessageBranchContent,
  MessageBranchPicker,
  MessageContent,
  MessageFailed,
  ModelSelector,
  PromptInput,
  PromptInputAttach,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  Reasoning,
  ReasoningStep,
  RunTimeline,
  Sources,
  Step,
  StepDescription,
  StepList,
  StepTitle,
  StreamingText,
  Suggestion,
  Suggestions,
  TaskQueue,
  TaskQueueItem,
  Terminal,
  Thinking,
  ToolCall,
  TypingIndicator,
  UsageMeter,
  VoiceInput,
  WebPreview,
  type ActivityStatus,
  type MessageAttachmentItem,
  type ModelOption,
  type RunEvent,
} from "@kairos-ds/ui";
import { CodeBlock, Markdown } from "@kairos-ds/ui/code";
import { BookOpenText, Bot, Bug, FileText, GitPullRequest, Globe, HardDrive, MessagesSquare, RotateCcw, Search, ThumbsDown, ThumbsUp } from "lucide-react";
import { useState, type ReactNode } from "react";
import { join, text, type Control, type PlaygroundEntry, type Props } from "../types";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** A select's value as a literal type, or undefined when left out. */
const lit = <T extends string>(v: unknown) => (typeof v === "string" && v ? (v as T) : undefined);
/** A number field's value, or the fallback. */
const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
/** A whole number between min and max. */
const clamp = (v: unknown, fallback: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(num(v, fallback))));
/** The attributes without the named playground-only ones (`name="…"`, `name={…}` or a bare `name`). */
const strip = (attrs: string, ...names: string[]) =>
  names
    .reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}(=("[^"]*"|\\{[^}]*\\}))?(?=\\s|$)`, "g"), ""), attrs)
    .replace(/\s+/g, " ")
    .trim();
/** `Name a b` from parts, dropping the empty ones. */
const tag = (name: string, ...parts: string[]) => join(name, parts.filter(Boolean).join(" "));
const count = (def: number, description: string): Control => ({ name: "count", kind: "number", default: String(def), description });

const wide = "w-[min(48rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]";
const medium = "w-[min(36rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]";
const narrow = "w-[min(26rem,calc(100vw-6rem))]";

/* -------------------------------------------------------------------------- */
/* Sample material: one coding-agent session, as in the docs demos            */
/* -------------------------------------------------------------------------- */

const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
/** A tiny drawn screenshot, so the stage needs no network images. */
const swatch = (label: string) =>
  svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="#8884"/><rect x="20" y="24" width="120" height="10" rx="2" fill="#8886"/><rect x="20" y="44" width="80" height="10" rx="2" fill="#8886"/><text x="20" y="96" font-family="monospace" font-size="12" fill="#888">${label}</text></svg>`,
  );

const sourceList = [
  { href: "https://www.rfc-editor.org/rfc/rfc6265#section-5.4", title: "RFC 6265: HTTP State Management Mechanism", snippet: 'The user agent includes stored cookies in the Cookie header, separated by "; ".' },
  { href: "https://developer.mozilla.org/docs/Web/HTTP/Headers/Cookie", title: "Cookie header", snippet: "A list of name-value pairs in the form of <cookie-name>=<cookie-value>." },
  { href: "https://github.com/jshttp/cookie", title: "jshttp/cookie: HTTP server cookie parsing and serialization" },
  { href: "https://web.dev/articles/samesite-cookies-explained", title: "SameSite cookies explained", snippet: "Lax is a good default for cookies that affect the display of the site." },
  { href: "https://owasp.org/www-community/HttpOnly", title: "HttpOnly", snippet: "Mitigates the risk of a client-side script accessing the protected cookie." },
];

const models: ModelOption[] = [
  { id: "claude-opus", name: "Claude Opus", provider: "Anthropic", icon: <Bot strokeWidth={1.75} />, description: "Deepest reasoning, for hard multi-file changes.", capabilities: ["reasoning", "vision", "tools"], context: 1_000_000, cost: { input: 5, output: 25 } },
  { id: "claude-sonnet", name: "Claude Sonnet", provider: "Anthropic", icon: <Bot strokeWidth={1.75} />, description: "The everyday default: fast, careful, tool-savvy.", capabilities: ["reasoning", "vision", "tools"], context: 1_000_000, cost: { input: 3, output: 15 } },
  { id: "claude-haiku", name: "Claude Haiku", provider: "Anthropic", icon: <Bot strokeWidth={1.75} />, description: "Quick edits and lookups at a fraction of the cost.", capabilities: ["vision", "tools"], context: 200_000, cost: { input: 1, output: 5 } },
  { id: "qwen-coder", name: "Qwen Coder 32B", provider: "Local", icon: <HardDrive strokeWidth={1.75} />, description: "Runs on this machine; nothing leaves it.", capabilities: ["code", "tools"], context: 128_000, cost: { input: 0, output: 0 } },
  { id: "llama-70b", name: "Llama 70B", provider: "Local", icon: <HardDrive strokeWidth={1.75} />, capabilities: ["tools"], context: 128_000, disabled: true, disabledReason: "Not downloaded" },
];

const samples = {
  ts: `import { parse } from "cookie";

/** One parser for the session cookie, used by every route. */
export function readSessionCookie(req: Request): string | null {
  const header = req.headers.get("cookie") ?? "";
  return parse(header).session ?? null;
}

export async function getSession(req: Request) {
  const token = readSessionCookie(req);
  if (!token) return null;
  return sessions.verify(token);
}`,
  bash: "pnpm test --filter auth -- --reporter=dot\n# 14 passed, 1 failed (login › redirects after sign-in)",
  json: `{
  "name": "shop",
  "version": "2.4.0",
  "scripts": {
    "test": "vitest run",
    "build": "next build"
  }
}`,
};

const markdownSamples = {
  reply: `The redirect loop comes from **two different cookie parsers**. \`login.tsx\` reads the session with a regex that stops at the first \`;\`, so a cookie set after \`session\` leaves the token truncated.

I moved parsing into one helper and pointed both routes at it:

\`\`\`ts
export function readSessionCookie(req: Request): string | null {
  return parse(req.headers.get("cookie") ?? "").session ?? null;
}
\`\`\`

The cookie format follows [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265), section 5.4.`,
  table: `Both routes now read the cookie the same way:

| Route | Before | After |
| --- | --- | --- |
| \`/login\` | regex | \`readSessionCookie\` |
| \`/account\` | \`cookie.parse\` | \`readSessionCookie\` |`,
  tasks: `### What is left

- [x] Extract the helper
- [x] Update both call sites
- [ ] Update the test that still mocks the old regex

> One test still fails on purpose, so you can decide how to fix it.`,
};

const refactorRun: RunEvent[] = [
  { id: "m1", kind: "message", label: "Plan: move cookie parsing into one helper", at: 0, duration: 900 },
  { id: "t1", kind: "tool", label: "list_files", target: "src/", at: 1000, duration: 240, detail: "auth.ts · session.ts · routes/login.tsx · routes/account.tsx" },
  { id: "t2", kind: "tool", label: "read_file", target: "src/session.ts", at: 1350, duration: 310 },
  { id: "t3", kind: "tool", label: "grep", target: '"getSession("', at: 1750, duration: 520, detail: "2 call sites: login.tsx:14, account.tsx:9" },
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
].join("\n");

const reasoningSteps = [
  { at: 0, title: "Reproduce: redirect only in Safari", body: "Chrome and Firefox send the session cookie first." },
  { at: 1100, title: "Both routes read the cookie, differently", body: "login.tsx uses a regex that stops at the first ';'." },
  { at: 2200, title: "Rename the cookie to avoid the clash", body: "Would sign every user out.", discarded: true },
  { at: 3300, title: "Extract one parser and use it everywhere", body: "Same behaviour for every route; one place to change." },
];

const branches = [
  "Rename the cookie to sid so the two parsers stop clashing.",
  "Pin Safari to the old cookie order with a middleware shim.",
  "Extract readSessionCookie() and use it in both routes. No user is signed out.",
  "Keep both parsers, but make the regex read up to the end of the header.",
];

const suggestionItems = [
  { label: "Update the failing test", icon: <Bug strokeWidth={1.75} />, iconCode: "<Bug />" },
  { label: "Open a pull request", icon: <GitPullRequest strokeWidth={1.75} />, iconCode: "<GitPullRequest />" },
  { label: "Explain how auth works in this repo", icon: <Search strokeWidth={1.75} />, iconCode: "<Search />" },
  { label: "Why only Safari?", icon: <BookOpenText strokeWidth={1.75} />, iconCode: "<BookOpenText />" },
];

const plan = [
  { title: "Read the auth module", detail: "4 files, 380 lines" },
  { title: "Move cookie parsing into one helper", detail: "session.ts" },
  { title: "Update the two call sites", detail: "login.tsx, account.tsx" },
  { title: "Run the auth tests", detail: "vitest run auth" },
];

const photos: MessageAttachmentItem[] = ["before", "after", "detail", "label", "angle", "box"].map((l) => ({ name: `${l}.png`, type: "image/png", url: swatch(l), alt: `Screenshot: ${l}` }));

/* -------------------------------------------------------------------------- */
/* Stages with state                                                          */
/* -------------------------------------------------------------------------- */

const briefVersions = [
  "Heat-pump subsidies in five EU countries.\n\nGermany pays the most per install (up to 70%), but only for owner-occupied homes.",
  "Heat-pump subsidies in five EU countries, 2025.\n\nGermany pays the most per install (up to 70% of €30,000), but only for owner-occupied homes. France caps grants by household income; Italy's 65% tax credit ends in December.",
];

function ArtifactStage({ status, title, versions, footer }: Props) {
  const [version, setVersion] = useState(2);
  const body = briefVersions[version - 1] ?? "";
  const ready = status === undefined || status === "ready";
  return (
    <Artifact status={lit<"generating" | "ready" | "failed">(status)}>
      <ArtifactHeader>
        <ArtifactIcon>
          <FileText strokeWidth={1.75} />
        </ArtifactIcon>
        <div className="grid min-w-0">
          <ArtifactTitle>{text(title)}</ArtifactTitle>
          <ArtifactMeta>Markdown · {body.length} characters</ArtifactMeta>
        </div>
        <ArtifactActions>
          {versions && ready ? <ArtifactVersions count={2} value={version} onValueChange={setVersion} /> : null}
          <ArtifactCopy value={body} />
          <ArtifactDownload filename={text(title) || "brief.md"} data={body} type="text/markdown" />
        </ArtifactActions>
      </ArtifactHeader>
      <ArtifactContent className="whitespace-pre-line">{status === "generating" ? body.slice(0, 60) : body}</ArtifactContent>
      {footer ? <ArtifactFooter>From 27 sources · revised after you asked for amounts</ArtifactFooter> : null}
    </Artifact>
  );
}

function WebPreviewStage(p: Props) {
  const [src, setSrc] = useState(text(p.src) || "https://example.com/");
  return (
    <WebPreview
      src={src}
      onNavigate={setSrc}
      title={text(p.title) || "Preview"}
      height={num(p.height, 360)}
      defaultDevice={lit<"desktop" | "tablet" | "mobile">(p.defaultDevice)}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Entries                                                                    */
/* -------------------------------------------------------------------------- */

/** Playgrounds for the agent area. */
export const agent: Record<string, PlaygroundEntry> = {
  artifact: {
    render: (p) => <ArtifactStage {...p} />,
    extra: [
      { name: "title", kind: "text", default: "subsidy-brief.md", description: "ArtifactTitle." },
      { name: "versions", kind: "boolean", default: true, description: "ArtifactVersions: previous / next, once ready." },
      { name: "footer", kind: "boolean", default: true, description: "ArtifactFooter with the provenance line." },
    ],
    skip: ["label", "href", "startedAt"],
    stageClassName: medium,
    code: (attrs, v) => {
      const ready = !v.status || v.status === "ready";
      return `<${tag("Artifact", strip(attrs, "title", "versions", "footer"))}>
  <ArtifactHeader>
    <ArtifactIcon><FileText /></ArtifactIcon>
    <div className="grid min-w-0">
      <ArtifactTitle>${text(v.title)}</ArtifactTitle>
      <ArtifactMeta>Markdown · 214 characters</ArtifactMeta>
    </div>
    <ArtifactActions>${v.versions && ready ? "\n      <ArtifactVersions count={2} value={version} onValueChange={setVersion} />" : ""}
      <ArtifactCopy value={brief} />
      <ArtifactDownload filename="${text(v.title)}" data={brief} type="text/markdown" />
    </ArtifactActions>
  </ArtifactHeader>
  <ArtifactContent>{brief}</ArtifactContent>${v.footer ? "\n  <ArtifactFooter>From 27 sources · revised after you asked for amounts</ArtifactFooter>" : ""}
</Artifact>`;
    },
  },

  attachment: {
    render: (p) => (
      <Attachments>
        <Attachment
          name={text(p.name) || "file"}
          size={typeof p.size === "number" ? p.size : undefined}
          type={text(p.type) || undefined}
          variant={lit<"chip" | "tile">(p.variant)}
          status={lit<"uploading" | "ready" | "error">(p.status)}
          progress={typeof p.progress === "number" ? p.progress : undefined}
          error={text(p.error) || undefined}
          previewUrl={p.image ? swatch("login") : undefined}
          onRemove={p.removable ? () => {} : undefined}
          onRetry={p.status === "error" ? () => {} : undefined}
        />
      </Attachments>
    ),
    extra: [
      { name: "image", kind: "boolean", default: false, description: "previewUrl: a thumbnail (tile shows the image itself)." },
      { name: "removable", kind: "boolean", default: true, description: "Pass onRemove: shows the remove button." },
    ],
    override: {
      name: { default: "safari-redirect.har" },
      size: { default: "1840000" },
      progress: { default: "0.6", description: "0–1 while uploading." },
      error: { default: "Larger than 50 MB", description: "Shown when status is error." },
    },
    skip: ["previewUrl", "icon", "actions"],
    stageClassName: narrow,
    code: (attrs, v) =>
      `<Attachments>\n  <${tag("Attachment", strip(attrs, "image", "removable"), v.image ? 'previewUrl="/uploads/login.png"' : "", v.removable ? "onRemove={remove}" : "", v.status === "error" ? "onRetry={retry}" : "")} />\n</Attachments>`,
  },

  "chat-widget": {
    // The frame's transform makes it the containing block, so the fixed launcher sits in its corner. Kept closed: the
    // open panel is a second dialog on the page.
    render: (p) => (
      <div className="relative h-80 overflow-hidden rounded-2xl border border-border bg-background [transform:translateZ(0)]">
        <div className="grid gap-2 p-6">
          <p className="font-display text-heading-4 text-foreground">Linen overshirt</p>
          <p className="max-w-xs text-body-sm text-muted-foreground">A store page. The chat waits in the corner until it is needed.</p>
          <Button size="sm" variant="outline" className="w-fit">
            Add to bag
          </Button>
        </div>
        <ChatWidget unread={num(p.unread, 0)} side={lit<"left" | "right">(p.side)}>
          <ChatWidgetTrigger variant={lit<"default" | "primary">(p.variant)} label={text(p.label) || undefined} />
        </ChatWidget>
      </div>
    ),
    extra: [
      { name: "label", kind: "text", default: "Chat with us", description: "ChatWidgetTrigger label (its accessible name)." },
      { name: "variant", kind: "select", options: ["default", "primary"], default: "", description: "ChatWidgetTrigger: ink launcher, or the accent." },
    ],
    override: { unread: { default: "2" } },
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("ChatWidget", strip(attrs, "label", "variant"))}>\n  <${tag("ChatWidgetTrigger", v.variant ? `variant="${text(v.variant)}"` : "", v.label ? `label=${JSON.stringify(v.label)}` : "")} />\n  <ChatWidgetPanel>\n    <ChatWidgetHeader name="Nora" statusText="Support · usually replies in 2 min" />\n    <ChatWidgetBody>{/* Conversation */}</ChatWidgetBody>\n    <ChatWidgetFooter>{/* PromptInput */}</ChatWidgetFooter>\n  </ChatWidgetPanel>\n</ChatWidget>`,
  },

  checkpoint: {
    render: (p) => (
      <Checkpoint
        state={lit<"idle" | "confirming" | "restoring" | "restored">(p.state)}
        label={text(p.label)}
        at={num(p.at, 3800)}
        consequence={p.consequence ? "Undoes 3 file edits and 1 test run made after this point. Your own edits are kept." : undefined}
        restoreLabel={text(p.restoreLabel) || undefined}
        restoreIcon={p.restoreIcon as ReactNode}
        onRestore={() => {}}
      />
    ),
    extra: [
      { name: "label", kind: "text", default: "Before editing session.ts", description: "What the state was at this point." },
      { name: "consequence", kind: "boolean", default: true, description: "What restoring throws away, shown in the confirm step." },
    ],
    nodes: { restoreIcon: <RotateCcw /> },
    nodeCode: { restoreIcon: "<RotateCcw />" },
    override: { at: { default: "3800" }, state: { description: "Controlled state; leave unset to let it manage its own confirm step." } },
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("Checkpoint", strip(attrs, "consequence"), v.consequence ? 'consequence="Undoes 3 file edits and 1 test run made after this point. Your own edits are kept."' : "", "onRestore={restore}")} />`,
  },

  citation: {
    render: (p) => (
      <p className="text-body">
        Session cookies should be marked HttpOnly so scripts cannot read them
        <Citation index={num(p.index, 1)} href={text(p.href) || "#"} title={text(p.title)} source={text(p.source) || undefined} quote={text(p.quote) || undefined} />.
      </p>
    ),
    override: {
      index: { default: "1" },
      href: { default: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies" },
      title: { default: "Using HTTP cookies" },
      quote: { default: "A cookie with the HttpOnly attribute can't be accessed by JavaScript." },
    },
    stageClassName: narrow,
    code: (attrs) => `<p>\n  Session cookies should be marked HttpOnly so scripts cannot read them\n  <${tag("Citation", attrs)} />.\n</p>`,
  },

  "code-block": {
    render: (p) => {
      const lang = lit<keyof typeof samples>(p.language) ?? "ts";
      return (
        <CodeBlock
          code={samples[lang]}
          language={lang}
          filename={text(p.filename) || undefined}
          showLineNumbers={p.showLineNumbers === true}
          startingLineNumber={num(p.startingLineNumber, 1)}
          highlightLines={text(p.highlightLines) || undefined}
          defaultWrap={p.defaultWrap === true}
          copyable={p.copyable !== false}
        />
      );
    },
    extra: [
      { name: "language", kind: "select", options: ["ts", "bash", "json"], default: "ts", description: "Also picks the sample code." },
      { name: "highlightLines", kind: "text", default: "4-7", description: 'Lines to mark: "4-7", "2,5".' },
      { name: "defaultWrap", kind: "boolean", default: false, description: "Start with long lines wrapped." },
    ],
    override: { filename: { default: "src/session.ts" }, showLineNumbers: { default: true } },
    skip: ["code", "actions", "wrap"],
    stageClassName: medium,
    code: (attrs) => `<${tag("CodeBlock", attrs, "code={source}")} />`,
  },

  "context-window": {
    // A flex row, so the compact gauge button is centred too.
    render: (p) => (
      <div className="flex justify-center [&>*]:flex-1 [&>button]:flex-none">
        <ContextWindow
          variant={lit<"full" | "compact">(p.variant)}
          max={num(p.max, 200_000)}
          reserved={num(p.reserved, 0)}
          compactAt={num(p.compactAt, 0.8)}
          label={text(p.label) || undefined}
          onCompact={p.compactable ? () => {} : undefined}
          segments={[
            { id: "system", label: "System", value: 7_400 },
            { id: "files", label: "Files", value: 41_000 },
            { id: "conversation", label: "Conversation", value: num(p.conversation, 92_000) },
          ]}
        />
      </div>
    ),
    extra: [
      { name: "conversation", kind: "number", default: "92000", description: "Tokens in the Conversation segment (System 7 400, Files 41 000)." },
      { name: "compactable", kind: "boolean", default: true, description: "Pass onCompact: shows Compact now near the limit." },
    ],
    override: { max: { default: "200000" }, reserved: { default: "8000" } },
    skip: ["locale"],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("ContextWindow", strip(attrs, "conversation", "compactable"))}\n  segments={[\n    { id: "system", label: "System", value: 7_400 },\n    { id: "files", label: "Files", value: 41_000 },\n    { id: "conversation", label: "Conversation", value: ${text(v.conversation) || "92000"} },\n  ]}${v.compactable ? "\n  onCompact={compact}" : ""}\n/>`,
  },

  conversation: {
    render: (p) => {
      const turns = clamp(p.count, 3, 0, 6);
      return (
        <Conversation streaming={p.streaming === true} className="h-96 rounded-2xl border border-border bg-card">
          <ConversationContent contentClassName="gap-6 px-5">
            {turns === 0 ? (
              <ConversationEmpty
                icon={<MessagesSquare strokeWidth={1.75} />}
                title="Ask about this repository"
                description="The agent can read the code, run the tests and open a pull request when you say so."
              />
            ) : null}
            {Array.from({ length: turns }, (_, i) =>
              i % 2 === 0 ? (
                <Message key={i} from="user">
                  <MessageContent>{i === 0 ? "Login sometimes redirects back to /login after signing in. Can you find out why?" : "Can you also update the failing test?"}</MessageContent>
                </Message>
              ) : (
                <Message key={i} from="agent">
                  <MessageContent>
                    <p>
                      {i === 1
                        ? "The session cookie is parsed in two places, and the regex in login.tsx stops at the first semicolon. I moved parsing into one helper and pointed both routes at it."
                        : "Done: the test now mocks readSessionCookie() instead of the old regex, and all 15 auth tests pass."}
                    </p>
                  </MessageContent>
                </Message>
              ),
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
      );
    },
    extra: [count(3, "Turns in the transcript (0 shows ConversationEmpty).")],
    skip: ["threshold"],
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("Conversation", strip(attrs, "count"))}>\n  <ConversationContent>\n${Number(v.count) === 0 ? '    <ConversationEmpty icon={<MessagesSquare />} title="Ask about this repository" description="…" />' : "    {turns.map((t) => (\n      <Message key={t.id} from={t.from}>\n        <MessageContent>{t.text}</MessageContent>\n      </Message>\n    ))}"}\n  </ConversationContent>\n  <ConversationScrollButton />\n</Conversation>`,
  },

  elapsed: {
    // A finished span (since and until fixed), so the stage never reads the clock.
    render: (p) => <Elapsed since={0} until={num(p.seconds, 64) * 1000} format={lit<"duration" | "timecode">(p.format)} className="text-body" />,
    extra: [{ name: "seconds", kind: "number", default: "64", description: "until − since. A live timer passes only since." }],
    code: (attrs, v) => `<${tag("Elapsed", "since={0}", `until={${num(Number(v.seconds), 64) * 1000}}`, strip(attrs, "seconds"))} />`,
  },

  feedback: {
    render: (p) => (
      <Message from="agent">
        <MessageContent>
          <p>I moved cookie parsing into one helper and pointed both routes at it. One test still mocks the old regex.</p>
        </MessageContent>
        <Feedback
          defaultValue={lit<"up" | "down">(p.defaultValue) ?? null}
          subject={text(p.subject) || undefined}
          positiveReasons={p.positiveReasons ? ["Accurate", "Clear", "Saved me time"] : undefined}
          upIcon={p.upIcon as ReactNode}
          downIcon={p.downIcon as ReactNode}
        />
      </Message>
    ),
    extra: [
      { name: "defaultValue", kind: "select", options: ["up", "down"], default: "", description: "Start rated. The reason form opens when a thumb is pressed." },
      { name: "positiveReasons", kind: "boolean", default: false, description: "Offer reasons after a thumbs-up too." },
    ],
    nodes: { upIcon: <ThumbsUp />, downIcon: <ThumbsDown /> },
    nodeCode: { upIcon: "<ThumbsUp />", downIcon: "<ThumbsDown />" },
    stageClassName: medium,
    code: (attrs, v) =>
      `<Message from="agent">\n  <MessageContent>…</MessageContent>\n  <${tag("Feedback", strip(attrs, "positiveReasons"), v.positiveReasons ? 'positiveReasons={["Accurate", "Clear", "Saved me time"]}' : "")} />\n</Message>`,
  },

  markdown: {
    render: (p) => <Markdown streaming={p.streaming === true}>{markdownSamples[lit<keyof typeof markdownSamples>(p.sample) ?? "reply"]}</Markdown>,
    extra: [{ name: "sample", kind: "select", options: ["reply", "table", "tasks"], default: "reply", description: "The Markdown source shown." }],
    skip: ["children", "components"],
    stageClassName: medium,
    code: (attrs) => `<${tag("Markdown", strip(attrs, "sample"))}>{answer}</Markdown>`,
  },

  "message-attachments": {
    render: (p) => {
      const items: MessageAttachmentItem[] = [
        ...photos.slice(0, clamp(p.images, 3, 0, 6)),
        ...(p.files
          ? [
              { name: "return-label-4821.pdf", type: "application/pdf", url: "#", size: 48_200 },
              { name: "auth-report.csv", type: "text/csv", url: "#", size: 2_100 },
            ]
          : []),
        ...(p.audio ? [{ name: "voice-note.m4a", type: "audio/mp4", url: "data:audio/mp4,", duration: 48 }] : []),
        ...(p.failed ? [{ name: "full-export.zip", url: "#", size: 84_000_000, status: "failed" as const, error: "Larger than 50 MB" }] : []),
      ];
      return (
        <Message from="user">
          <MessageAttachments items={items} onRetry={() => {}} />
          <MessageContent>Here is what I see after signing in.</MessageContent>
        </Message>
      );
    },
    extra: [
      { name: "images", kind: "number", default: "3", description: "Images in the grid (0–6): single, pair, mosaic, square." },
      { name: "files", kind: "boolean", default: true, description: "Two file cards (PDF, CSV)." },
      { name: "audio", kind: "boolean", default: false, description: "A voice note." },
      { name: "failed", kind: "boolean", default: false, description: "A file that failed to send, with Retry." },
    ],
    stageClassName: medium,
    code: (attrs) =>
      `<Message from="user">\n  <${tag("MessageAttachments", "items={items}", "onRetry={retry}", strip(attrs, "images", "files", "audio", "failed"))} />\n  <MessageContent>Here is what I see after signing in.</MessageContent>\n</Message>`,
  },

  "message-branch": {
    render: (p) => {
      const n = clamp(p.count, 3, 1, branches.length);
      return (
        <MessageBranch defaultIndex={clamp(p.defaultIndex, n - 1, 0, n - 1)} label={text(p.label) || undefined}>
          <MessageBranchContent>
            {branches.slice(0, n).map((b) => (
              <Message key={b} from="agent">
                <MessageContent>
                  <p>{b}</p>
                </MessageContent>
              </Message>
            ))}
          </MessageBranchContent>
          <MessageBranchPicker />
        </MessageBranch>
      );
    },
    extra: [count(3, "Branches (1 hides the picker)."), { name: "defaultIndex", kind: "number", default: "2", description: "Zero-based branch shown first." }],
    stageClassName: medium,
    code: (attrs) =>
      `<${tag("MessageBranch", strip(attrs, "count"))}>\n  <MessageBranchContent>\n    {responses.map((r) => (\n      <Message key={r.id} from="agent"><MessageContent>{r.text}</MessageContent></Message>\n    ))}\n  </MessageBranchContent>\n  <MessageBranchPicker />\n</MessageBranch>`,
  },

  message: {
    render: (p) => {
      const status = lit<"sending" | "sent" | "failed">(p.status);
      return (
        <Message from={lit<"user" | "agent" | "system">(p.from)} status={status}>
          {p.author ? (
            <MessageAuthor>
              Agent <Badge variant="ai">Generated</Badge>
            </MessageAuthor>
          ) : null}
          <MessageContent>
            <p>{text(p.children)}</p>
          </MessageContent>
          {status === "failed" ? <MessageFailed onRetry={() => {}} /> : null}
          {p.actions ? (
            <MessageActions>
              <Button size="sm" variant="ghost">
                Copy
              </Button>
              <Button size="sm" variant="ghost">
                Retry
              </Button>
            </MessageActions>
          ) : null}
        </Message>
      );
    },
    extra: [
      {
        name: "children",
        kind: "text",
        default: "Three changes: the email field now has a visible label, errors are announced, and the submit button keeps focus while it works.",
        description: "MessageContent.",
      },
      { name: "author", kind: "boolean", default: true, description: "MessageAuthor." },
      { name: "actions", kind: "boolean", default: true, description: "MessageActions with Copy and Retry." },
    ],
    skip: ["onRetry", "reason"],
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("Message", strip(attrs, "author", "actions"))}>${v.author ? '\n  <MessageAuthor>Agent <Badge variant="ai">Generated</Badge></MessageAuthor>' : ""}\n  <MessageContent>${text(v.children)}</MessageContent>${v.status === "failed" ? "\n  <MessageFailed onRetry={retry} />" : ""}${v.actions ? '\n  <MessageActions>\n    <Button size="sm" variant="ghost">Copy</Button>\n    <Button size="sm" variant="ghost">Retry</Button>\n  </MessageActions>' : ""}\n</Message>`,
  },

  "model-selector": {
    render: (p) => (
      <ModelSelector
        models={models}
        defaultValue={text(p.defaultValue) || undefined}
        placeholder={text(p.placeholder) || undefined}
        searchPlaceholder={text(p.searchPlaceholder) || undefined}
      />
    ),
    extra: [
      {
        name: "defaultValue",
        kind: "select",
        options: models.filter((m) => !m.disabled).map((m) => m.id),
        default: "claude-sonnet",
        description: "The model chosen first.",
      },
    ],
    skip: ["align", "side", "contentClassName", "locale"],
    code: (attrs) => `<${tag("ModelSelector", "models={models}", attrs)} />`,
  },

  "prompt-input": {
    render: (p) => (
      <PromptInput status={lit<"idle" | "streaming">(p.status)} attachmentsDisabled={p.attachmentsDisabled === true} defaultValue={text(p.defaultValue) || undefined}>
        <PromptInputTextarea placeholder={text(p.placeholder) || undefined} />
        <PromptInputToolbar>
          {p.attach ? <PromptInputAttach /> : null}
          {p.hint ? <span className="font-mono text-overline text-muted-foreground">Enter to send · Shift+Enter for a new line</span> : null}
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    ),
    extra: [
      { name: "placeholder", kind: "text", default: "Describe a change, paste a screenshot, or drop files here…", description: "PromptInputTextarea placeholder." },
      { name: "defaultValue", kind: "text", default: "", description: "Text already in the field." },
      { name: "attach", kind: "boolean", default: true, description: "PromptInputAttach in the toolbar." },
      { name: "hint", kind: "boolean", default: false, description: "A keyboard hint in the toolbar." },
    ],
    skip: ["accept", "maxSize", "maxFiles", "allowSendWhileUploading"],
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("PromptInput", strip(attrs, "placeholder", "attach", "hint"), "onSend={send}", "onStop={stop}")}>${v.attach ? "\n  <PromptInputAttachments />" : ""}\n  <PromptInputTextarea${v.placeholder ? ` placeholder=${JSON.stringify(v.placeholder)}` : ""} />\n  <PromptInputToolbar>${v.attach ? "\n    <PromptInputAttach />" : ""}${v.hint ? '\n    <span className="font-mono text-overline text-muted-foreground">Enter to send · Shift+Enter for a new line</span>' : ""}\n    <PromptInputSubmit />\n  </PromptInputToolbar>\n</PromptInput>`,
  },

  reasoning: {
    render: (p) => (
      <Reasoning active={p.active === true} duration={p.active ? undefined : num(p.duration, 4200)} conclusion={p.conclusion as ReactNode} defaultOpen={p.defaultOpen === true}>
        {reasoningSteps.slice(0, clamp(p.count, 4, 1, 4)).map((s) => (
          <ReasoningStep key={s.at} title={s.title} at={s.at} discarded={s.discarded}>
            {s.body}
          </ReasoningStep>
        ))}
      </Reasoning>
    ),
    extra: [{ name: "defaultOpen", kind: "boolean", default: true, description: "Start expanded." }, count(4, "ReasoningSteps (1–4); the third is discarded.")],
    nodes: { conclusion: "Extract one parser" },
    nodeCode: { conclusion: '"Extract one parser"' },
    override: { duration: { default: "4200", description: "ms it took; shown once not active." } },
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("Reasoning", strip(attrs, "count", ...(v.active ? ["duration"] : [])))}>\n  {steps.map((s) => (\n    <ReasoningStep key={s.at} title={s.title} at={s.at} discarded={s.discarded}>{s.body}</ReasoningStep>\n  ))}\n</Reasoning>`,
  },

  "run-timeline": {
    render: (p) => (
      <RunTimeline
        title={text(p.title) || undefined}
        events={refactorRun}
        duration={num(p.duration, 11_000)}
        live={p.live === true}
        defaultPosition={typeof p.defaultPosition === "number" ? p.defaultPosition : undefined}
      />
    ),
    extra: [{ name: "title", kind: "text", default: "Refactor session handling", description: "The heading." }],
    override: { duration: { default: "11000", description: "Length of the run in ms." } },
    skip: ["position"],
    stageClassName: wide,
    code: (attrs) => `<${tag("RunTimeline", "events={events}", attrs)} />`,
  },

  sources: {
    render: (p) => (
      <Sources
        sources={sourceList.slice(0, clamp(p.count, 3, 1, sourceList.length)).map((s, i) => (i === 0 && p.icons ? { ...s, icon: <BookOpenText strokeWidth={1.75} /> } : s))}
        label={text(p.label) || undefined}
        defaultOpen={p.defaultOpen === true}
      />
    ),
    extra: [
      { name: "defaultOpen", kind: "boolean", default: true, description: "Start expanded." },
      count(3, "Sources (1–5)."),
      { name: "icons", kind: "boolean", default: false, description: "An icon on the first source instead of its mark." },
    ],
    override: { label: { default: "", description: 'Trigger text. Empty: "Used 3 sources".' } },
    skip: ["idPrefix"],
    stageClassName: medium,
    code: (attrs) => `<${tag("Sources", "sources={sources}", strip(attrs, "count", "icons"))} />`,
  },

  "step-list": {
    render: (p) => {
      const status = lit<ActivityStatus>(p.status) ?? "running";
      return (
        <StepList>
          {plan.map((s, i) => {
            const st: ActivityStatus = i < 2 ? "success" : i === 2 ? status : "pending";
            return (
              <Step key={s.title} status={st}>
                <StepTitle>{s.title}</StepTitle>
                {p.descriptions && st !== "pending" ? <StepDescription className="font-mono text-overline">{s.detail}</StepDescription> : null}
              </Step>
            );
          })}
        </StepList>
      );
    },
    extra: [{ name: "descriptions", kind: "boolean", default: true, description: "StepDescription under started steps." }],
    override: { status: { default: "running", description: "Status of the third Step (the two before are done, the last pending)." } },
    stageClassName: narrow,
    code: (_attrs, v) =>
      `<StepList>\n${plan
        .map((s, i) => {
          const st = i < 2 ? "success" : i === 2 ? text(v.status) || "running" : "pending";
          return `  <Step status="${st}">\n    <StepTitle>${s.title}</StepTitle>${v.descriptions && st !== "pending" ? `\n    <StepDescription>${s.detail}</StepDescription>` : ""}\n  </Step>`;
        })
        .join("\n")}\n</StepList>`,
  },

  "streaming-text": {
    render: (p) => (
      <StreamingText streaming={p.streaming === true}>
        <p>{text(p.children)}</p>
      </StreamingText>
    ),
    extra: [
      {
        name: "children",
        kind: "text",
        default: "The session cookie was parsed in two places, so I moved it into readSessionCookie() in session.ts and pointed both routes at",
        description: "The text so far.",
      },
    ],
    override: { streaming: { default: true } },
    stageClassName: medium,
    code: (attrs, v) => `<${tag("StreamingText", strip(attrs, "children"))}>\n  <p>${text(v.children)}</p>\n</StreamingText>`,
  },

  suggestions: {
    render: (p) => (
      <Suggestions layout={lit<"inline" | "list">(p.layout)} label={text(p.label) || undefined}>
        {suggestionItems.slice(0, clamp(p.count, 3, 1, 4)).map((s) => (
          <Suggestion key={s.label} icon={p.icons ? s.icon : undefined}>
            {s.label}
          </Suggestion>
        ))}
      </Suggestions>
    ),
    extra: [count(3, "Suggestions (1–4)."), { name: "icons", kind: "boolean", default: false, description: "An icon on each Suggestion." }],
    skip: ["value", "asChild"],
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("Suggestions", strip(attrs, "count", "icons"), "onSelect={send}")}>\n${suggestionItems
        .slice(0, clamp(Number(v.count), 3, 1, 4))
        .map((s) => `  <Suggestion${v.icons ? ` icon={${s.iconCode}}` : ""}>${s.label}</Suggestion>`)
        .join("\n")}\n</Suggestions>`,
  },

  "task-queue": {
    render: (p) => (
      <TaskQueue title={text(p.title) || undefined}>
        <TaskQueueItem status="running" title="Read 27 national agency pages" icon={<Globe strokeWidth={1.75} />} detail="16 of 27 pages" progress={num(p.progress, 0.6)} onCancel={() => {}} />
        <TaskQueueItem
          status={p.failed ? "error" : "success"}
          title="Download the 2025 budget PDF"
          detail={p.failed ? "403 from bmwk.de after 3 tries" : "bmwk.de"}
          duration={2600}
          onRetry={() => {}}
        />
        <TaskQueueItem status="waiting" title="Choose which countries to compare" detail="12 qualify; the brief has room for 5" />
        <TaskQueueItem status="pending" title="Draft the comparison table" onCancel={() => {}} />
      </TaskQueue>
    ),
    extra: [
      { name: "title", kind: "text", default: "Research: EU heat-pump subsidies", description: "The heading." },
      { name: "progress", kind: "number", default: "0.6", description: "0–1 of the first, running task." },
      { name: "failed", kind: "boolean", default: true, description: "The second task failed (shows Retry)." },
    ],
    skip: ["summary", "status", "detail", "startedAt", "duration", "name"],
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("TaskQueue", strip(attrs, "progress", "failed"))}>\n  <TaskQueueItem status="running" title="Read 27 national agency pages" icon={<Globe />} detail="16 of 27 pages" progress={${num(Number(v.progress), 0.6)}} onCancel={cancel} />\n  <TaskQueueItem status="${v.failed ? "error" : "success"}" title="Download the 2025 budget PDF" detail="${v.failed ? "403 from bmwk.de after 3 tries" : "bmwk.de"}" duration={2600} onRetry={retry} />\n  <TaskQueueItem status="waiting" title="Choose which countries to compare" detail="12 qualify; the brief has room for 5" />\n  <TaskQueueItem status="pending" title="Draft the comparison table" onCancel={cancel} />\n</TaskQueue>`,
  },

  terminal: {
    render: (p) => (
      <Terminal
        command={text(p.command)}
        cwd={text(p.cwd) || undefined}
        output={testLog}
        exitCode={p.running ? undefined : typeof p.exitCode === "number" ? p.exitCode : undefined}
        running={p.running === true}
        duration={p.running ? undefined : typeof p.duration === "number" ? p.duration : undefined}
        maxLines={num(p.maxLines, 14)}
        defaultExpanded={p.defaultExpanded === true}
        copyable={p.copyable !== false}
      />
    ),
    override: {
      command: { default: "pnpm test auth" },
      cwd: { default: "~/shop" },
      exitCode: { default: "1" },
      duration: { default: "4200" },
      maxLines: { default: "8" },
    },
    stageClassName: medium,
    code: (attrs, v) => `<${tag("Terminal", v.running ? strip(attrs, "exitCode", "duration") : attrs, "output={log}")} />`,
  },

  thinking: {
    render: (p) => (
      <Thinking active={p.active === true} duration={p.active ? undefined : num(p.duration, 3000)} label={text(p.label) || undefined} defaultOpen={p.defaultOpen === true}>
        <p>{text(p.children)}</p>
      </Thinking>
    ),
    extra: [
      {
        name: "children",
        kind: "text",
        default: "The login route reads the cookie itself, and so does the account route. If both go through one helper, the session format can change in one place.",
        description: "ThinkingContent text.",
      },
      { name: "defaultOpen", kind: "boolean", default: true, description: "Start expanded." },
    ],
    override: { duration: { default: "3000", description: "ms it took; shown once not active." } },
    stageClassName: medium,
    code: (attrs, v) => `<${tag("Thinking", strip(attrs, "children", ...(v.active ? ["duration"] : [])))}>\n  <p>${text(v.children)}</p>\n</Thinking>`,
  },

  "tool-call": {
    render: (p) => (
      <ToolCall
        name={text(p.name) || "tool"}
        target={text(p.target) || undefined}
        status={lit<ActivityStatus>(p.status) ?? "running"}
        duration={typeof p.duration === "number" ? p.duration : undefined}
        input={p.input ? '{ "target": "src/session.ts" }' : undefined}
        output={p.output ? 'export async function getSession(req: Request) {\n  const raw = req.headers.get("cookie") ?? "";\n  …' : undefined}
      />
    ),
    extra: [
      { name: "target", kind: "text", default: "src/session.ts", description: "The one argument a person needs." },
      { name: "input", kind: "boolean", default: true, description: "Full input, shown when expanded." },
      { name: "output", kind: "boolean", default: true, description: "Result, shown when expanded." },
    ],
    override: { name: { default: "read_file" }, duration: { default: "310" } },
    stageClassName: medium,
    code: (attrs, v) => `<${tag("ToolCall", strip(attrs, "input", "output"), v.input ? "input={input}" : "", v.output ? "output={output}" : "")} />`,
  },

  "typing-indicator": {
    render: (p) => (
      <TypingIndicator variant={lit<"text" | "bubble">(p.variant)} name={text(p.name) || undefined} activity={text(p.activity) || undefined} announce={p.announce === true} />
    ),
    override: { name: { default: "Nora" }, activity: { default: "looking up your order" } },
  },

  "usage-meter": {
    render: (p) => <UsageMeter label={text(p.label) || "Usage"} value={num(p.value, 132_000)} max={num(p.max, 200_000)} warnAt={num(p.warnAt, 0.8)} />,
    extra: [
      { name: "value", kind: "number", default: "132000", description: "Used so far." },
      { name: "max", kind: "number", default: "200000", description: "The limit. The level follows: warn from warnAt, full at max." },
    ],
    override: { label: { default: "Context" } },
    skip: ["level", "locale"],
    stageClassName: narrow,
  },

  "voice-input": {
    // Only draws what it is given: no microphone is opened.
    render: (p) => (
      <VoiceInput
        status={lit<"idle" | "recording" | "transcribing">(p.status) ?? "idle"}
        level={num(p.level, 0)}
        bars={clamp(p.bars, 16, 4, 48)}
        disabled={p.disabled === true}
        onStart={() => {}}
        onStop={() => {}}
        onCancel={() => {}}
      />
    ),
    override: { level: { default: "0.6", description: "0–1 live input level while recording." } },
    skip: ["micIcon", "stopIcon"],
    code: (attrs) => `<${tag("VoiceInput", attrs, "onStart={start}", "onStop={stop}", "onCancel={cancel}")} />`,
  },

  "web-preview": {
    render: (p) => <WebPreviewStage {...p} />,
    extra: [{ name: "defaultDevice", kind: "select", options: ["desktop", "tablet", "mobile"], default: "", description: "Frame width to start with." }],
    override: {
      src: { default: "https://example.com/" },
      title: { default: "Preview of the generated landing page" },
      height: { default: "360" },
    },
    skip: ["device", "sandbox"],
    stageClassName: wide,
    code: (attrs) => `<${tag("WebPreview", attrs, "onNavigate={setSrc}")} />`,
  },
};
