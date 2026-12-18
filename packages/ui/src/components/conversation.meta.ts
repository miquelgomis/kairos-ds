import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Conversation",
  slug: "conversation",
  kind: "agent",
  group: "Conversation",
  summary: "The scrolling frame of a transcript: follows new content while you are at the bottom, lets go when you scroll up, and counts what arrived meanwhile.",
  use: [
    "Any chat or agent transcript that grows while people read it",
    "Streaming answers where the view should follow tokens without fighting the reader",
  ],
  avoid: [
    "Static lists of past messages that never grow: a plain list is enough",
    "Announcing every streamed token: set `streaming` so the log stays busy until the turn is complete",
  ],
  parts: [
    { name: "Conversation", slot: "conversation", description: "Non-scrolling frame; owns follow state and positions the jump control." },
    { name: "ConversationContent", slot: "conversation-content", description: "The scrolling viewport, a focusable `log`." },
    { name: "ConversationContent (inner)", slot: "conversation-messages", description: "The centred column that holds the turns." },
    { name: "ConversationEmpty", slot: "conversation-empty", description: "What the transcript says before the first prompt." },
    { name: "ConversationScrollButton", slot: "conversation-scroll-button", description: "\"Jump to latest\" with the count of new messages; only rendered while released." },
    { name: "ConversationEmpty (icon)", slot: "conversation-empty-icon", description: "The agent-green circle that hosts the empty-state icon." },
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<ConversationLabels>", description: "On Conversation; parts read them. Every string, for translation: log (name of ConversationContent), emptyTitle, jumpToLatest and jumpWithUnread(label, n, fmt). Part props (label, title) still win. Defaults in defaultConversationLabels." },
    { name: "streaming", type: "boolean", default: "false", description: "Marks the log busy while the agent writes, so assistive tech reads the finished turn once." },
    { name: "threshold", type: "number", default: "64", description: "Distance in px from the bottom that re-engages following when scrolling down." },
    { name: "onFollowingChange", type: "(following: boolean) => void", description: "Called when the view starts or stops following." },
    { name: "label (ConversationContent)", type: "string", default: "\"Conversation\"", description: "Accessible name of the log." },
    { name: "contentClassName (ConversationContent)", type: "string", description: "Classes for the inner column (width, gap, padding)." },
    { name: "useConversation()", type: "hook", description: "Returns { following, unread, streaming, scrollToLatest }." },
    { name: "icon (ConversationEmpty)", type: "ReactNode", description: "Any icon (SVG, icon font span with data-icon, or <img>) above the empty-state title; sized 20px unless it has its own size-*." },
    { name: "icon (ConversationScrollButton)", type: "ReactNode", description: "Replaces the arrow. Any icon source; sized 14px unless it has its own size-*." },
  ],
  states: ["data-state=following|released", "data-streaming", "data-unread (scroll button)"],
  tokens: ["background", "popover", "popover-foreground", "border", "accent", "accent-foreground", "foreground", "muted-foreground", "ai", "ai-muted", "ai-foreground", "ring", "font-display", "text-heading-3", "text-label", "text-caption"],
  motion: ["snap-in", "press", "hover"],
  accessibility: {
    role: "log",
    keyboard: [
      { keys: "Tab", action: "Focuses the transcript so it can be scrolled from the keyboard" },
      { keys: "Arrow keys / Page Up / Page Down / Home / End", action: "Scroll the transcript; scrolling up releases following" },
      { keys: "Enter / Space (jump control)", action: "Returns to the latest turn, resumes following and moves focus to the transcript" },
    ],
    notes: [
      "role=log with aria-live=polite and aria-relevant=additions: new turns are read in order.",
      "aria-busy is set while `streaming`, so the turn is read once complete rather than token by token.",
      "The view never moves focus on its own; sending a user message re-engages following.",
      "The jump control names the unread count: \"Jump to latest, 3 new messages\".",
      "Wheeling up inside a nested scroller (a code block) that can still scroll up keeps following.",
    ],
  },
  registryDependencies: ["utils", "icons"],
  dependencies: [],
  example: `<Conversation streaming={status === "streaming"} className="h-[32rem]">
  <ConversationContent>
    {messages.map((m) => (
      <Message key={m.id} from={m.from}><MessageContent>{m.text}</MessageContent></Message>
    ))}
  </ConversationContent>
  <ConversationScrollButton />
</Conversation>`,
});
