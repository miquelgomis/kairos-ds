"use client";

import {
  Attachment,
  Attachments,
  Button,
  ChatWidget,
  ChatWidgetBody,
  ChatWidgetFooter,
  ChatWidgetHeader,
  ChatWidgetPanel,
  ChatWidgetTrigger,
  Citation,
  ContextWindow,
  Conversation,
  ConversationContent,
  ConversationEmpty,
  ConversationScrollButton,
  Feedback,
  Message,
  MessageAttachments,
  MessageFailed,
  MessageActions,
  MessageAuthor,
  MessageBranch,
  MessageBranchContent,
  MessageBranchPicker,
  MessageContent,
  ModelSelector,
  PromptInput,
  PromptInputAttach,
  PromptInputAttachments,
  PromptInputDropArea,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  Reasoning,
  ReasoningStep,
  Sources,
  Suggestion,
  Suggestions,
  ToolCall,
  TypingIndicator,
  VoiceInput,
  type MessageAttachmentItem,
  type ModelOption,
  type PromptMessage,
  type VoiceInputStatus,
} from "@kairos-ds/ui";
import {
  CodeBlock,
  Markdown,
} from "@kairos-ds/ui/code";
import { BookOpenText, Bot, Bug, FileSpreadsheet, GitPullRequest, HardDrive, MessagesSquare, Search } from "lucide-react";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { useReplay } from "./use-replay";

/* -------------------------------------------------------------------------- */
/* Shared material: one real coding-agent session                             */
/* -------------------------------------------------------------------------- */

const question = "Login sometimes redirects back to /login after a successful sign-in. Can you find out why and fix it?";

const answer = `The redirect loop comes from **two different cookie parsers**. \`login.tsx\` reads the session with a regex that stops at the first \`;\`, so a cookie set after \`session\` (Safari adds \`__cf_bm\`) leaves the token truncated.

I moved parsing into one helper and pointed both routes at it:

\`\`\`ts title="src/session.ts" {3-5}
import { parse } from "cookie";

export function readSessionCookie(req: Request): string | null {
  return parse(req.headers.get("cookie") ?? "").session ?? null;
}
\`\`\`

| Route | Before | After |
| --- | --- | --- |
| \`/login\` | regex | \`readSessionCookie\` |
| \`/account\` | \`cookie.parse\` | \`readSessionCookie\` |

- [x] Extract the helper
- [x] Update both call sites
- [ ] Update the test that still mocks the old regex

The cookie format follows [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265), section 5.4.`;

const sources = [
  { href: "https://www.rfc-editor.org/rfc/rfc6265#section-5.4", icon: <BookOpenText strokeWidth={1.75} />, title: "RFC 6265: HTTP State Management Mechanism", snippet: "The user agent includes stored cookies in the Cookie header, separated by \"; \"." },
  { href: "https://developer.mozilla.org/docs/Web/HTTP/Headers/Cookie", title: "Cookie header", snippet: "A list of name-value pairs in the form of <cookie-name>=<cookie-value>." },
  { href: "https://github.com/jshttp/cookie", title: "jshttp/cookie: HTTP server cookie parsing and serialization" },
];

const models: ModelOption[] = [
  { id: "claude-opus", name: "Claude Opus", provider: "Anthropic", icon: <Bot strokeWidth={1.75} />, description: "Deepest reasoning, for hard multi-file changes.", capabilities: ["reasoning", "vision", "tools"], context: 1_000_000, cost: { input: 5, output: 25 } },
  { id: "claude-sonnet", name: "Claude Sonnet", provider: "Anthropic", icon: <Bot strokeWidth={1.75} />, description: "The everyday default: fast, careful, tool-savvy.", capabilities: ["reasoning", "vision", "tools"], context: 1_000_000, cost: { input: 3, output: 15 } },
  { id: "claude-haiku", name: "Claude Haiku", provider: "Anthropic", icon: <Bot strokeWidth={1.75} />, description: "Quick edits and lookups at a fraction of the cost.", capabilities: ["vision", "tools"], context: 200_000, cost: { input: 1, output: 5 } },
  { id: "qwen-coder", name: "Qwen Coder 32B", provider: "Local", icon: <HardDrive strokeWidth={1.75} />, description: "Runs on this machine; nothing leaves it.", capabilities: ["code", "tools"], context: 128_000, cost: { input: 0, output: 0 } },
  { id: "llama-70b", name: "Llama 70B", provider: "Local", icon: <HardDrive strokeWidth={1.75} />, capabilities: ["tools"], context: 128_000, disabled: true, disabledReason: "Not downloaded" },
];

const tsSource = `import { parse } from "cookie";

/** One parser for the session cookie, used by every route. */
export function readSessionCookie(req: Request): string | null {
  const header = req.headers.get("cookie") ?? "";
  return parse(header).session ?? null;
}

export async function getSession(req: Request) {
  const token = readSessionCookie(req);
  if (!token) return null;
  return sessions.verify(token);
}`;

/** Reveal a string over a window of the replay clock. */
function reveal(text: string, t: number, from: number, to: number) {
  if (t <= from) return "";
  if (t >= to) return text;
  return text.slice(0, Math.floor(((t - from) / (to - from)) * text.length));
}


/* -------------------------------------------------------------------------- */
/* Attachment material: drawn stand-ins, so the demos need no network          */
/* -------------------------------------------------------------------------- */

const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** A browser window showing the /login page again: the bug, as a screenshot. */
const loginScreenshot = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300"><rect width="480" height="300" fill="#f4f1ea"/><rect width="480" height="28" fill="#e2ded4"/><circle cx="16" cy="14" r="5" fill="#c9c4b8"/><circle cx="32" cy="14" r="5" fill="#c9c4b8"/><circle cx="48" cy="14" r="5" fill="#c9c4b8"/><rect x="80" y="7" width="300" height="14" rx="7" fill="#fbfaf6"/><text x="92" y="18" font-family="monospace" font-size="9" fill="#6b675e">app.example.com/login?next=%2Faccount</text><text x="170" y="96" font-family="sans-serif" font-size="20" fill="#2a2823">Sign in</text><rect x="140" y="116" width="200" height="30" rx="4" fill="#fbfaf6" stroke="#c9c4b8"/><rect x="140" y="156" width="200" height="30" rx="4" fill="#fbfaf6" stroke="#c9c4b8"/><rect x="140" y="200" width="200" height="32" rx="4" fill="#2a2823"/><text x="214" y="221" font-family="sans-serif" font-size="12" fill="#fbfaf6">Continue</text></svg>`,
);

/** A parcel with a crushed corner. */
const damagedParcel = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#d9d4c7"/><path d="M90 110 L210 70 L320 105 L320 225 L200 262 L90 225 Z" fill="#b8925f"/><path d="M90 110 L200 148 L320 105" fill="none" stroke="#8e6d42" stroke-width="3"/><path d="M200 148 L200 262" stroke="#8e6d42" stroke-width="3"/><path d="M262 125 L300 150 L285 172 L318 190 L320 105 Z" fill="#9c7a4b"/><path d="M262 125 L285 172" stroke="#6e5232" stroke-width="2"/><rect x="120" y="150" width="56" height="34" fill="#efe9dc" transform="rotate(18 148 167)"/></svg>`,
);

const returnLabelUrl = "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iajw8L1R5cGUvQ2F0YWxvZy9QYWdlcyAyIDAgUj4+ZW5kb2JqCjIgMCBvYmo8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PmVuZG9iagozIDAgb2JqPDwvVHlwZS9QYWdlL1BhcmVudCAyIDAgUi9NZWRpYUJveFswIDAgMjg4IDQzMl0vQ29udGVudHMgNCAwIFIvUmVzb3VyY2VzPDwvRm9udDw8L0YxIDUgMCBSPj4+Pj4+ZW5kb2JqCjQgMCBvYmo8PC9MZW5ndGggODg+PnN0cmVhbQpCVCAvRjEgMTggVGYgMjQgMzgwIFRkIChSRVRVUk4gTEFCRUwpIFRqIDAgLTI4IFRkIC9GMSAxMSBUZiAoT3JkZXIgNDgyMSAtIHByZXBhaWQpIFRqIEVUCmVuZHN0cmVhbSBlbmRvYmoKNSAwIG9iajw8L1R5cGUvRm9udC9TdWJ0eXBlL1R5cGUxL0Jhc2VGb250L0hlbHZldGljYT4+ZW5kb2JqCnRyYWlsZXI8PC9Sb290IDEgMCBSPj4KJSVFT0Y=";

/** Pretend upload: progress over ~1.2 s, honouring abort. */
function fakeUpload(file: File, { signal, onProgress }: { signal: AbortSignal; onProgress: (p: number) => void }) {
  return new Promise<{ url: string }>((resolve, reject) => {
    let p = 0;
    const id = window.setInterval(() => {
      p = Math.min(1, p + 0.12 + Math.random() * 0.1);
      onProgress(p);
      if (p >= 1) {
        window.clearInterval(id);
        resolve({ url: URL.createObjectURL(file) });
      }
    }, 120);
    signal.addEventListener("abort", () => {
      window.clearInterval(id);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

/** What a sent composer message becomes in the transcript. */
function toItems(message: PromptMessage): MessageAttachmentItem[] {
  return message.attachments.map((a) => ({
    id: a.id,
    name: a.name,
    type: a.type,
    size: a.size,
    alt: a.alt,
    url: a.url ?? a.previewUrl ?? URL.createObjectURL(a.file),
  }));
}

type Turn = { id: number; from: "user" | "agent"; text: string; files?: MessageAttachmentItem[] };

function TurnView({ turn, small }: { turn: Turn; small?: boolean }) {
  return (
    <Message from={turn.from}>
      {turn.files?.length ? <MessageAttachments items={turn.files} /> : null}
      {turn.text ? <MessageContent className={small ? "text-body-sm" : undefined}>{turn.text}</MessageContent> : null}
    </Message>
  );
}

/* -------------------------------------------------------------------------- */

function ConversationDemo() {
  const { t } = useReplay(9800);
  const start = useRef(Date.now());
  const [extra, setExtra] = useState<Turn[]>([]);
  const [model, setModel] = useState("claude-sonnet");
  const reply = (message: PromptMessage) =>
    setExtra((x) => [
      ...x,
      { id: x.length, from: "user", text: message.text, files: toItems(message) },
      {
        id: x.length + 1,
        from: "agent",
        text: message.attachments.length
          ? `Got ${message.attachments.length === 1 ? message.attachments[0]!.name : `${message.attachments.length} files`}. This is a demo, so nothing runs, but they landed in the transcript.`
          : "This is a demo, so nothing runs, but your prompt landed and the view followed it.",
      },
    ]);
  const reasoningDone = t >= 2400;
  const shown = reveal(answer, t, 3000, 8600);
  const streaming = t >= 3000 && t < 8600;

  return (
    <div className="grid w-full max-w-2xl gap-6">
    <PromptInputDropArea className="grid w-full overflow-hidden rounded-2xl border border-border bg-card">
      <Conversation streaming={streaming} className="h-[30rem]">
        <ConversationContent contentClassName="gap-6 px-5">
          <Message from="user">
            <MessageAttachments
              items={[
                { name: "Screenshot 09.41.12.png", type: "image/png", url: loginScreenshot, size: 214_000, alt: "Safari back on the sign-in page after signing in" },
                { name: "auth-server.log", type: "text/plain", url: "data:text/plain,302%20%2Faccount%0A302%20%2Flogin%3Fnext%3D%2Faccount", size: 18_400 },
              ]}
            />
            <MessageContent>{question}</MessageContent>
          </Message>
          <Message from="agent">
            <MessageAuthor>Agent · {models.find((m) => m.id === model)?.name}</MessageAuthor>
            {t >= 300 ? (
              <Reasoning
                active={!reasoningDone}
                startedAt={start.current + 300}
                duration={reasoningDone ? 2100 : undefined}
                conclusion="Two parsers disagree; unify them"
              >
                <ReasoningStep title="Reproduce: redirect only in Safari" at={300} />
                {t >= 1000 ? <ReasoningStep title="Both routes read the cookie, differently" at={1000}>login.tsx uses a regex; account.tsx uses cookie.parse.</ReasoningStep> : null}
                {t >= 1600 ? <ReasoningStep title="Rename the cookie to avoid the clash" at={1600} discarded>Would sign every user out.</ReasoningStep> : null}
                {t >= 2100 ? <ReasoningStep title="Extract one parser and use it everywhere" at={2100} /> : null}
              </Reasoning>
            ) : (
              <TypingIndicator name="Agent" activity="thinking" />
            )}
            {t >= 1100 ? (
              <div className="grid gap-0.5">
                <ToolCall name="grep" target={'"session" src/routes'} status={t >= 1500 ? "success" : "running"} startedAt={start.current + 1100} duration={400} />
                {t >= 1600 ? <ToolCall name="edit_file" target="src/session.ts" status={t >= 2600 ? "success" : "running"} startedAt={start.current + 1600} duration={1000} /> : null}
              </div>
            ) : null}
            {shown ? (
              <MessageContent>
                <Markdown streaming={streaming}>{shown}</Markdown>
              </MessageContent>
            ) : null}
            {t >= 8700 ? (
              <>
                <Sources sources={sources} />
                <MessageActions>
                  <Feedback />
                </MessageActions>
                <Suggestions onSelect={(s) => setExtra((x) => [...x, { id: x.length, from: "user", text: s }])}>
                  <Suggestion>Update the failing test</Suggestion>
                  <Suggestion>Why only Safari?</Suggestion>
                  <Suggestion>Open a pull request</Suggestion>
                </Suggestions>
              </>
            ) : null}
          </Message>
          {extra.map((m) => (
            <TurnView key={m.id} turn={m} />
          ))}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="border-t border-border p-3">
        <PromptInput
          status={streaming ? "streaming" : "idle"}
          accept="image/*,.pdf,.log,.txt,.json,.ts,.tsx,.har"
          maxSize={20_000_000}
          onUpload={fakeUpload}
          onSend={reply}
        >
          <PromptInputAttachments />
          <PromptInputTextarea placeholder="Ask a follow-up, paste a screenshot, or drop a file…" />
          <PromptInputToolbar>
            <PromptInputAttach />
            <ModelSelector models={models} value={model} onValueChange={setModel} side="top" />
            <ContextWindow
              variant="compact"
              max={200_000}
              reserved={8_000}
              segments={[
                { id: "system", label: "System", value: 7_400 },
                { id: "files", label: "Files", value: 41_000 },
                { id: "conversation", label: "Conversation", value: 18_000 + Math.round((t / 9800) * 22_000) },
              ]}
            />
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInput>
      </div>
    </PromptInputDropArea>
      <Conversation className="h-72 rounded-2xl border border-border bg-card">
        <ConversationContent label="New conversation">
          <ConversationEmpty
            icon={<MessagesSquare strokeWidth={1.75} />}
            title="Ask about this repository"
            description="The agent can read the code, run the tests and open a pull request when you say so."
          />
        </ConversationContent>
      </Conversation>
    </div>
  );
}

function CodeBlockDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-4">
      <CodeBlock filename="src/session.ts" language="ts" showLineNumbers highlightLines="4-7" code={tsSource} />
      <CodeBlock language="bash" code={"pnpm test --filter auth -- --reporter=dot\n# 14 passed, 1 failed (login › redirects after sign-in)"} />
    </div>
  );
}

function MarkdownDemo() {
  const { t, done } = useReplay(6000);
  return (
    <div className="w-full max-w-2xl text-left">
      <Markdown streaming={!done}>{done ? answer : reveal(answer, t, 0, 6000)}</Markdown>
    </div>
  );
}

function AttachmentDemo() {
  const { t } = useReplay(3200);
  const [removed, setRemoved] = useState<string[]>([]);
  const files = [
    { name: "safari-redirect.har", size: 1_840_000, status: t >= 2600 ? "ready" : "uploading", progress: Math.min(1, t / 2600) },
    { name: "login-loop.png", size: 312_000, type: "image/png", status: "ready" },
    { name: "server.log", size: 94_000_000, status: "error", error: "Larger than 50 MB" },
    { name: "conversion-by-route.csv", size: 21_400, type: "text/csv", status: "ready", icon: <FileSpreadsheet strokeWidth={1.75} /> },
  ] as const;
  return (
    <div className="grid w-full max-w-xl gap-6">
      <Attachments>
        {files
          .filter((f) => !removed.includes(f.name))
          .map((f) => (
            <Attachment key={f.name} {...f} onRemove={() => setRemoved((r) => [...r, f.name])} onRetry={f.status === "error" ? () => setRemoved([]) : undefined} />
          ))}
      </Attachments>
      <Attachments aria-label="Images in this message">
        <Attachment variant="tile" name="before.png" type="image/png" size={204_000} previewUrl={swatch("before")} />
        <Attachment variant="tile" name="after.png" type="image/png" size={198_000} previewUrl={swatch("after")} />
      </Attachments>
    </div>
  );
}

/** A tiny inline SVG screenshot stand-in, so the demo needs no network images. */
function swatch(label: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="#8884"/><rect x="20" y="24" width="120" height="10" rx="2" fill="#8886"/><rect x="20" y="44" width="80" height="10" rx="2" fill="#8886"/><text x="20" y="96" font-family="monospace" font-size="12" fill="#888">${label}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function ModelSelectorDemo() {
  const [value, setValue] = useState("claude-sonnet");
  return <ModelSelector models={models} value={value} onValueChange={setValue} />;
}

function SuggestionsDemo() {
  const [sent, setSent] = useState<string>();
  return (
    <div className="grid w-full max-w-xl gap-8">
      <div className="grid gap-2">
        <Suggestions onSelect={setSent}>
          <Suggestion>Update the failing test</Suggestion>
          <Suggestion>Why only Safari?</Suggestion>
          <Suggestion>Open a pull request</Suggestion>
        </Suggestions>
        <p className="text-caption text-muted-foreground" aria-live="polite">{sent ? `Sent: ${sent}` : "Arrow keys move; Enter sends."}</p>
      </div>
      <Suggestions layout="list" label="Start with" onSelect={setSent}>
        <Suggestion icon={<GitPullRequest strokeWidth={1.75} />}>Review the open pull requests</Suggestion>
        <Suggestion icon={<Bug strokeWidth={1.75} />}>Find flaky tests in the last 50 runs</Suggestion>
        <Suggestion icon={<Search strokeWidth={1.75} />}>Explain how auth works in this repo</Suggestion>
      </Suggestions>
    </div>
  );
}

function FeedbackDemo() {
  return (
    <Message from="agent" className="max-w-xl">
      <MessageContent>
        <p>I moved cookie parsing into one helper and pointed both routes at it. One test still mocks the old regex.</p>
      </MessageContent>
      <Feedback />
    </Message>
  );
}

function MessageBranchDemo() {
  return (
    <MessageBranch defaultIndex={2} className="max-w-xl">
      <MessageBranchContent>
        <Message from="agent"><MessageContent><p>Rename the cookie to <code>sid</code> so the two parsers stop clashing.</p></MessageContent></Message>
        <Message from="agent"><MessageContent><p>Pin Safari to the old cookie order with a middleware shim.</p></MessageContent></Message>
        <Message from="agent"><MessageContent><p>Extract <code>readSessionCookie()</code> and use it in both routes. No user is signed out.</p></MessageContent></Message>
      </MessageBranchContent>
      <MessageBranchPicker />
    </MessageBranch>
  );
}

function SourcesDemo() {
  return (
    <div className="grid w-full max-w-xl gap-3">
      <p className="text-body">
        Browsers join cookies with a semicolon and a space
        <Citation index={1} href={sources[0]!.href} title={sources[0]!.title} quote={sources[0]!.snippet} />, and the order is not guaranteed
        <Citation index={2} href={sources[1]!.href} title={sources[1]!.title} />.
      </p>
      <Sources sources={sources} defaultOpen />
    </div>
  );
}

function ReasoningDemo() {
  const { t, done } = useReplay(4200);
  const start = useRef(Date.now());
  const steps = [
    { at: 0, title: "Reproduce: redirect only in Safari", body: "Chrome and Firefox send the session cookie first." },
    { at: 1100, title: "Both routes read the cookie, differently", body: "login.tsx uses a regex that stops at the first ';'." },
    { at: 2200, title: "Rename the cookie to avoid the clash", body: "Would sign every user out.", discarded: true },
    { at: 3300, title: "Extract one parser and use it everywhere", body: "Same behaviour for every route; one place to change." },
  ];
  return (
    <Reasoning
      active={!done}
      startedAt={start.current}
      duration={done ? 4200 : undefined}
      conclusion="Extract one parser"
      defaultOpen
      className="w-full max-w-xl"
    >
      {steps
        .filter((s) => t >= s.at)
        .map((s) => (
          <ReasoningStep key={s.at} title={s.title} at={s.at} discarded={s.discarded}>
            {s.body}
          </ReasoningStep>
        ))}
    </Reasoning>
  );
}

function ContextWindowDemo() {
  const { t } = useReplay(5000);
  const [compacted, setCompacted] = useState(false);
  const conversation = compacted ? 22_000 : 40_000 + Math.round((t / 5000) * 92_000);
  return (
    <div className="grid w-full max-w-md gap-8">
      <ContextWindow
        max={200_000}
        reserved={8_000}
        segments={[
          { id: "system", label: "System", value: 7_400 },
          { id: "files", label: "Files", value: 41_000 },
          { id: "conversation", label: "Conversation", value: conversation },
        ]}
        onCompact={() => setCompacted(true)}
      />
      <div className="flex justify-center">
        <ContextWindow
          variant="compact"
          max={200_000}
          segments={[
            { id: "system", label: "System", value: 7_400 },
            { id: "files", label: "Files", value: 41_000 },
            { id: "conversation", label: "Conversation", value: conversation },
          ]}
        />
      </div>
    </div>
  );
}

function VoiceInputDemo() {
  const [status, setStatus] = useState<VoiceInputStatus>("idle");
  const [level, setLevel] = useState(0);
  const [text, setText] = useState("");
  useEffect(() => {
    if (status !== "recording") return;
    // A stand-in for an AnalyserNode: speech-like bursts and pauses.
    let frame = 0;
    const id = window.setInterval(() => {
      frame++;
      const speaking = Math.sin(frame / 9) > -0.3;
      setLevel(speaking ? 0.25 + Math.abs(Math.sin(frame * 1.7)) * 0.7 : 0.05);
    }, 60);
    return () => window.clearInterval(id);
  }, [status]);
  useEffect(() => {
    if (status !== "transcribing") return;
    const id = window.setTimeout(() => {
      setText("Check why login redirects back on Safari.");
      setStatus("idle");
    }, 1600);
    return () => window.clearTimeout(id);
  }, [status]);
  return (
    <div className="grid w-full max-w-md justify-items-center gap-4">
      <VoiceInput
        status={status}
        level={level}
        onStart={() => {
          setText("");
          setStatus("recording");
        }}
        onStop={() => setStatus("transcribing")}
        onCancel={() => setStatus("idle")}
      />
      <p className="min-h-6 text-center text-body-lg text-pretty text-foreground">{text || <span className="text-muted-foreground">Press the microphone, then speak.</span>}</p>
    </div>
  );
}

function TypingIndicatorDemo() {
  const { done } = useReplay(5500);
  const sent = useRef(Date.now());
  return (
    <div className="grid w-full max-w-md gap-4">
      <Message from="user"><MessageContent>Where is my order #4821?</MessageContent></Message>
      {done ? (
        <Message from="agent"><MessageContent><p>It left the warehouse this morning and arrives Thursday.</p></MessageContent></Message>
      ) : (
        <TypingIndicator name="Nora" activity="looking up your order" startedAt={sent.current} variant="bubble" />
      )}
    </div>
  );
}

function ChatWidgetDemo() {
  const [open, setOpen] = useState(false);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [messages, setMessages] = useState<Turn[]>([
    { id: 0, from: "agent", text: "Hi, I'm Nora. Ask me about orders, returns or sizing." },
    {
      id: 1,
      from: "user",
      text: "My order arrived like this. The shirt inside is fine but the box is crushed.",
      files: [{ name: "parcel.jpg", type: "image/jpeg", url: damagedParcel, size: 1_240_000, alt: "Parcel with its top corner crushed in" }],
    },
    {
      id: 2,
      from: "agent",
      text: "Sorry it arrived like that. Here's a prepaid return label: print it, or show it on your phone at any drop-off point.",
      files: [{ name: "return-label-4821.pdf", type: "application/pdf", url: returnLabelUrl, size: 48_200 }],
    },
  ]);
  const [typing, setTyping] = useState(false);
  const [unread, setUnread] = useState(1);
  const send = (message: PromptMessage) => {
    setMessages((m) => [...m, { id: m.length, from: "user", text: message.text, files: toItems(message) }]);
    setTyping(true);
    window.setTimeout(() => {
      setTyping(false);
      setMessages((m) => [
        ...m,
        {
          id: m.length,
          from: "agent",
          text: message.attachments.length ? "Thanks, I've added that to your case. A person from the returns team will confirm within a day." : "Thanks. I've noted that on order #4821.",
        },
      ]);
    }, 1800);
  };
  return (
    // The demo frame contains the widget instead of the viewport corner.
    <div ref={setFrame} className="relative h-[40rem] w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-background [transform:translateZ(0)]">
      <div className="grid gap-2 p-8">
        <p className="font-display text-heading-3 text-foreground">Linen overshirt</p>
        <p className="max-w-sm text-body-sm text-muted-foreground">
          A store page. The chat sits in the corner until it is needed; drop a photo anywhere on the panel to attach it.
        </p>
        <Button size="sm" variant="outline" className="w-fit">Add to bag</Button>
      </div>
      <ChatWidget
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (o) setUnread(0);
        }}
        unread={unread}
      >
        <ChatWidgetTrigger />
        <ChatWidgetPanel container={frame} className="sm:h-[34rem]">
          <ChatWidgetHeader name="Nora" statusText="Support · usually replies in 2 min" />
          <ChatWidgetBody>
            <Conversation streaming={typing} className="flex-1">
              <ConversationContent contentClassName="gap-4 px-4 py-4">
                {messages.length === 0 ? <ConversationEmpty /> : null}
                {messages.map((m) => (
                  <TurnView key={m.id} turn={m} small />
                ))}
                {typing ? <TypingIndicator name="Nora" variant="bubble" /> : null}
              </ConversationContent>
              <ConversationScrollButton />
            </Conversation>
          </ChatWidgetBody>
          <ChatWidgetFooter>
            <PromptInput onSend={send} accept="image/*,.pdf" maxSize={10_000_000} maxFiles={4} onUpload={fakeUpload} className="p-2">
              <PromptInputAttachments />
              <PromptInputTextarea placeholder="Write a message…" aria-label="Message" />
              <PromptInputToolbar>
                <PromptInputAttach aria-label="Attach a photo or PDF" />
                <PromptInputSubmit />
              </PromptInputToolbar>
            </PromptInput>
          </ChatWidgetFooter>
        </ChatWidgetPanel>
      </ChatWidget>
    </div>
  );
}

function PromptInputDemo() {
  const [sent, setSent] = useState<Turn[]>([]);
  return (
    <div className="grid w-full max-w-xl gap-4">
      {sent.map((t) => (
        <TurnView key={t.id} turn={t} />
      ))}
      <PromptInput
        accept="image/*,.pdf,.log,.txt,.csv"
        maxSize={5_000_000}
        maxFiles={4}
        onUpload={fakeUpload}
        onSend={(m) => setSent((s) => [...s, { id: s.length, from: "user", text: m.text, files: toItems(m) }])}
      >
        <PromptInputAttachments />
        <PromptInputTextarea placeholder="Describe a change, paste a screenshot, or drop files here…" />
        <PromptInputToolbar>
          <PromptInputAttach />
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <p className="text-caption text-muted-foreground">Images, PDF, logs and CSV up to 5 MB · four files per message</p>
    </div>
  );
}

function MessageAttachmentsDemo() {
  const photos: MessageAttachmentItem[] = [
    { name: "parcel.jpg", type: "image/jpeg", url: damagedParcel, alt: "Parcel with its top corner crushed in" },
    { name: "login.png", type: "image/png", url: loginScreenshot, alt: "Sign-in page shown again after signing in" },
    { name: "before.png", type: "image/png", url: swatch("before") },
    { name: "after.png", type: "image/png", url: swatch("after") },
    { name: "detail.png", type: "image/png", url: swatch("detail") },
    { name: "box-label.png", type: "image/png", url: swatch("label") },
  ];
  return (
    <div className="grid w-full max-w-2xl gap-8">
      <Message from="user">
        <MessageAttachments items={photos.slice(0, 3)} />
        <MessageContent>Three angles of the damage.</MessageContent>
      </Message>
      <Message from="agent">
        <MessageAuthor>Agent</MessageAuthor>
        <MessageAttachments
          items={[
            { name: "return-label-4821.pdf", type: "application/pdf", url: returnLabelUrl, size: 48_200 },
            { name: "auth-report.csv", type: "text/csv", url: "data:text/csv,route,before,after", size: 2_100 },
            { name: "session.ts", url: "data:text/plain,export%20%7B%7D", size: 940 },
            { name: "voice-note.m4a", type: "audio/mp4", url: "data:audio/mp4,", duration: 48 },
          ]}
        />
      </Message>
      <Message from="user" status="failed">
        <MessageAttachments items={photos} onRetry={() => {}} />
        <MessageAttachments items={[{ name: "full-export.zip", url: "#", size: 84_000_000, status: "failed", error: "Larger than 50 MB" }]} onRetry={() => {}} />
        <MessageFailed reason="Not sent: one file is too large." onRetry={() => {}} />
      </Message>
    </div>
  );
}

/** slug → demo for the conversation area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  conversation: { Demo: ConversationDemo, timed: true },
  "code-block": { Demo: CodeBlockDemo },
  markdown: { Demo: MarkdownDemo, timed: true },
  attachment: { Demo: AttachmentDemo, timed: true },
  "model-selector": { Demo: ModelSelectorDemo },
  suggestions: { Demo: SuggestionsDemo },
  feedback: { Demo: FeedbackDemo },
  "message-branch": { Demo: MessageBranchDemo },
  sources: { Demo: SourcesDemo },
  reasoning: { Demo: ReasoningDemo, timed: true },
  "context-window": { Demo: ContextWindowDemo, timed: true },
  "voice-input": { Demo: VoiceInputDemo },
  "typing-indicator": { Demo: TypingIndicatorDemo, timed: true },
  "chat-widget": { Demo: ChatWidgetDemo },
  "prompt-input": { Demo: PromptInputDemo },
  "message-attachments": { Demo: MessageAttachmentsDemo },
};
