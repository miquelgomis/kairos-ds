"use client";

import * as React from "react";
import type { ComponentType } from "react";
import {
  Avatar,
  AvatarFallback,
  Button,
  Emoji,
  EmojiPicker,
  EmojiPickerPopover,
  EmojiReactions,
  EmojiShortcodeAutocomplete,
  Input,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  Rating,
  Textarea,
  type CustomEmoji,
  type EmojiSelection,
  type Reaction,
} from "@kairos-ds/ui";
import { Hash, MessageSquare, SmilePlus } from "lucide-react";
import { photo } from "./media";

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="font-display text-heading-4">{title}</h3>
        {description ? <p className="max-w-[60ch] text-body-sm text-pretty text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

const customEmoji: CustomEmoji[] = [
  { id: "kairos", name: "Kairos", src: "/brand/kairos-app-icon.svg", keywords: ["logo", "company", "design system"] },
  { id: "paper_and_pine", name: "Paper & Pine", src: photo("paper-pine-logo", 64, 64), keywords: ["logo", "client", "shop"] },
  { id: "ship_it", name: "Ship it", src: photo("ship-it", 64, 64), keywords: ["deploy", "release", "launch"] },
  { id: "sun_team", name: "Sun team", src: photo("sun-team-mascot", 64, 64), keywords: ["mascot", "team"] },
];

// ── emoji ────────────────────────────────────────────────────────────────

function HelpfulArticle() {
  const [value, setValue] = React.useState(0);
  return (
    <div className="grid w-full max-w-md justify-items-start gap-3 rounded-2xl border border-border bg-card p-5">
      <p id="helpful-q" className="text-label">
        Was this article helpful?
      </p>
      <Rating variant="emoji" max={3} aria-labelledby="helpful-q" value={value} onValueChange={setValue} showLabel name="helpful" />
      {value ? (
        <p className="text-body-sm text-muted-foreground animate-fade-in">Thanks. Your answer helps us fix the docs that confuse people.</p>
      ) : null}
    </div>
  );
}

const channels = [
  { emoji: "🚀", name: "launch-week", unread: 4 },
  { emoji: "🎨", name: "design-crit", unread: 0 },
  { emoji: "🛟", name: "support-escalations", unread: 12 },
];

function EmojiDemo() {
  return (
    <div className="grid w-full gap-10">
      <Section title="In running text" description="A label makes the emoji an image with a name. Without one it is decoration and screen readers skip it.">
        <p className="max-w-[60ch] text-body text-pretty">
          The release went out at 14:05 <Emoji emoji="🚀" label="rocket" /> and the error rate stayed flat <Emoji emoji="📉" label="chart decreasing" />. Thanks, everyone <Emoji emoji="🙏" />
        </p>
      </Section>
      <Section title="Sizes">
        <div className="flex flex-wrap items-end gap-4">
          {(["sm", "md", "lg", "xl"] as const).map((size) => (
            <Emoji key={size} emoji="🎉" size={size} label={`Party popper, ${size}`} />
          ))}
        </div>
      </Section>
      <Section title="Emoji avatars" description="variant tile puts the glyph on the round disc avatars use: channels, workspaces, bots.">
        <ul className="grid w-full max-w-sm gap-1">
          {channels.map((c) => (
            <li key={c.name}>
              <a href="#" className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors motion-hover hover:bg-accent focus-ring">
                <Emoji emoji={c.emoji} variant="tile" size="md" />
                <span className="flex min-w-0 flex-1 items-center gap-1 text-body-sm">
                  <Hash className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                  <span className="truncate">{c.name}</span>
                </span>
                {c.unread ? (
                  <span className="rounded-full bg-foreground px-1.5 text-caption font-semibold text-background tabular-nums">{c.unread}</span>
                ) : null}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-3">
          {(["sm", "md", "lg", "xl"] as const).map((size) => (
            <Emoji key={size} emoji="🤖" variant="tile" size={size} label="Support bot" />
          ))}
        </div>
      </Section>
      <Section title="Feedback faces" description='Rating with variant="emoji": one tab stop, arrows to move, a label for each face.'>
        <HelpfulArticle />
        <div className="flex flex-wrap items-center gap-3 text-body-sm text-muted-foreground">
          <span>Average support score</span>
          <Rating variant="emoji" value={4} readOnly size="sm" />
        </div>
      </Section>
    </div>
  );
}

// ── emoji-picker ─────────────────────────────────────────────────────────

function StatusComposer() {
  const [status, setStatus] = React.useState<EmojiSelection | null>(null);
  const [text, setText] = React.useState("In a workshop until 3pm");
  return (
    <div className="grid w-full max-w-md gap-2">
      <label htmlFor="status-text" className="text-label">
        Set a status
      </label>
      <div className="flex items-center gap-2">
        <EmojiPickerPopover custom={customEmoji} onSelect={setStatus}>
          <Button variant="outline" size="icon" aria-label={status ? `Status emoji: ${status.name}. Change` : "Choose a status emoji"}>
            {status ? (
              status.src ? <img src={status.src} alt="" className="size-5 rounded-xs" /> : <Emoji emoji={status.native} className="text-body-lg" />
            ) : (
              <SmilePlus />
            )}
          </Button>
        </EmojiPickerPopover>
        <Input id="status-text" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
    </div>
  );
}

function EmojiPickerDemo() {
  const [last, setLast] = React.useState<EmojiSelection | null>(null);
  return (
    <div className="grid w-full gap-10">
      <Section title="Inline, with custom emoji" description="Company logos and mascots sit in their own category and come up in search: try “logo” or “deploy”.">
        <div className="flex flex-wrap items-start gap-6">
          <EmojiPicker custom={customEmoji} onSelect={setLast} className="rounded-2xl border border-border bg-popover" />
          <p className="text-body-sm text-muted-foreground" aria-live="polite">
            {last ? (
              <>
                Picked <span className="text-foreground">{last.name}</span> <code className="font-mono text-code">{last.shortcode}</code>
              </>
            ) : (
              "Nothing picked yet."
            )}
          </p>
        </div>
      </Section>
      <Section title="In a popover" description="The search field takes focus on open; Escape clears the search, then closes; Shift+Enter picks without closing.">
        <StatusComposer />
      </Section>
    </div>
  );
}

// ── emoji-reactions ──────────────────────────────────────────────────────

const messageReactions: Reaction[] = [
  { emoji: "🎉", count: 6, reacted: true, users: ["You", "Ana Ruiz", "Leo Martín", "Marta Puig", "Joan Vidal", "Sara Gil"], label: "party popper" },
  { emoji: "🚀", count: 3, users: ["Ana Ruiz", "Leo Martín", "Pau Serra"], label: "rocket" },
  { emoji: "👀", count: 1, users: ["Marta Puig"], label: "eyes" },
];

function ChatMessage() {
  return (
    <article className="flex w-full max-w-xl gap-3 rounded-2xl border border-border bg-card p-4">
      <Avatar>
        <AvatarFallback>AR</AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 flex-1 gap-2">
        <p className="flex flex-wrap items-baseline gap-x-2 text-body-sm">
          <span className="font-semibold">Ana Ruiz</span>
          <time className="text-caption text-muted-foreground">10:42</time>
        </p>
        <p className="text-body text-pretty">Checkout v2 is live for 100% of traffic. Conversion is up 3.1% on the first 2,000 orders.</p>
        <EmojiReactions defaultReactions={messageReactions} burst pickerProps={{ custom: customEmoji }} />
      </div>
    </article>
  );
}

function CommentThread() {
  const [saving, setSaving] = React.useState(false);
  return (
    <article className="grid w-full max-w-xl gap-2 rounded-2xl border border-border bg-card p-4">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-body-sm">
        <MessageSquare className="size-4 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
        <span className="font-semibold">Leo Martín</span>
        <span className="text-muted-foreground">commented on “Pricing page copy”</span>
      </p>
      <p className="text-body-sm text-pretty">Can we drop “starting at”? People read it as a hidden fee.</p>
      <EmojiReactions
        size="sm"
        max={4}
        defaultReactions={[
          { emoji: "👍", count: 12, users: ["Ana Ruiz", "Pau Serra", "Sara Gil"], label: "thumbs up" },
          { emoji: "💯", count: 4, users: ["Joan Vidal"], label: "hundred points" },
          { emoji: "kairos", src: "/brand/kairos-app-icon.svg", count: 2, users: ["Marta Puig", "Ana Ruiz"], label: "Kairos" },
          { emoji: "🤔", count: 1, users: ["Pau Serra"], label: "thinking face" },
          { emoji: "😂", count: 2, users: ["Sara Gil", "Leo Martín"], label: "face with tears of joy" },
          { emoji: "🔥", count: 1, users: ["Joan Vidal"], label: "fire" },
        ]}
        onToggle={() => {
          // Every third save fails here, to show the rollback.
          setSaving(true);
          return new Promise((resolve, reject) =>
            setTimeout(() => {
              setSaving(false);
              (Math.random() < 0.33 ? reject : resolve)(null);
            }, 600),
          );
        }}
        pickerProps={{ custom: customEmoji }}
      />
      <p className="text-caption text-muted-foreground" aria-hidden="true">
        {saving ? "Saving…" : "Saves are slow here and one in three fails, so you can see the rollback."}
      </p>
    </article>
  );
}

function EmojiReactionsDemo() {
  return (
    <div className="grid w-full gap-10">
      <Section title="On a chat message" description="Your reactions are pink. Hover or focus a pill to see who reacted. burst adds a small pop of the emoji, if motion is on.">
        <ChatMessage />
      </Section>
      <Section title="On a comment, small, with overflow and a custom emoji">
        <CommentThread />
      </Section>
    </div>
  );
}

// ── emoji-shortcode-autocomplete ─────────────────────────────────────────

function CommentBox() {
  const [value, setValue] = React.useState("");
  const [posted, setPosted] = React.useState<string[]>([]);
  return (
    <form
      className="grid w-full max-w-xl gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!value.trim()) return;
        setPosted((p) => [...p, value.trim()]);
        setValue("");
      }}
    >
      <label htmlFor="comment" className="text-label">
        Comment
      </label>
      <EmojiShortcodeAutocomplete custom={customEmoji}>
        <Textarea id="comment" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Looks great :tada" rows={3} />
      </EmojiShortcodeAutocomplete>
      <div className="flex items-center justify-between gap-3">
        <p className="text-caption text-muted-foreground">
          Type <kbd className="font-mono">:</kbd> and two letters. <kbd className="font-mono">:fire:</kbd> turns into 🔥 by itself.
        </p>
        <Button type="submit" size="sm">
          Post
        </Button>
      </div>
      {posted.length ? (
        <ul className="grid gap-2">
          {posted.map((p, i) => (
            <li key={i} className="rounded-xl border border-border bg-card px-3 py-2 text-body-sm whitespace-pre-wrap">
              {p}
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}

function AgentPrompt() {
  return (
    <PromptInput className="w-full max-w-xl" onSubmit={() => undefined}>
      <EmojiShortcodeAutocomplete>
        <PromptInputTextarea placeholder="Reply to the agent. Try :thumbs" />
      </EmojiShortcodeAutocomplete>
      <PromptInputToolbar>
        <span className="text-caption text-muted-foreground">Enter sends, unless the emoji list is open</span>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}

function EmojiShortcodeAutocompleteDemo() {
  return (
    <div className="grid w-full gap-10">
      <Section title="Comment box">
        <CommentBox />
      </Section>
      <Section title="Prompt input" description="Wraps PromptInputTextarea without touching its ref or onChange.">
        <AgentPrompt />
      </Section>
    </div>
  );
}

export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  emoji: { Demo: EmojiDemo },
  "emoji-picker": { Demo: EmojiPickerDemo },
  "emoji-reactions": { Demo: EmojiReactionsDemo },
  "emoji-shortcode-autocomplete": { Demo: EmojiShortcodeAutocompleteDemo },
};
