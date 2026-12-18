import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Reasoning",
  slug: "reasoning",
  kind: "agent",
  group: "Conversation",
  summary: "The audit trail of a finished line of reasoning: numbered, timestamped steps under a one-line summary of how long it took.",
  use: ["After the model reasons in discrete steps you can name", "Showing which hypotheses were considered and dropped"],
  avoid: ["Free-form reasoning prose while the model is still thinking: use Thinking"],
  parts: [
    { name: "Reasoning", slot: "reasoning", description: "Collapsible root." },
    { name: "Reasoning (trigger)", slot: "reasoning-trigger", description: "\"Reasoned for 12 s · 4 steps — conclusion\"." },
    { name: "Reasoning (content)", slot: "reasoning-content", description: "Ordered list of steps." },
    { name: "ReasoningStep", slot: "reasoning-step", description: "One step: number, title, detail, timecode." },
    { name: "ReasoningStep (index)", slot: "reasoning-step-index", description: "Step number on the rail." },
    { name: "ReasoningStep (title)", slot: "reasoning-step-title", description: "What was considered." },
    { name: "ReasoningStep (body)", slot: "reasoning-step-body", description: "Detail." },
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<ReasoningLabels>", description: "On Reasoning; steps inherit them. Every string, for translation: reasoning, reasonedFor(duration), duration/spokenDuration (defaults formatDuration/describeDuration), steps(n, fmt), discarded and at(duration). Defaults in defaultReasoningLabels." },
    { name: "duration", type: "number", description: "ms the reasoning took." },
    { name: "active", type: "boolean", default: "false", description: "Steps still arriving; the trigger shows a live timer." },
    { name: "startedAt", type: "Date | number", description: "Start time for the live timer." },
    { name: "conclusion", type: "ReactNode", description: "One-line outcome shown beside the trigger while collapsed." },
    { name: "title (ReasoningStep)", type: "ReactNode", description: "The step." },
    { name: "at (ReasoningStep)", type: "number", description: "ms from the start, shown as T+00:03.2." },
    { name: "discarded (ReasoningStep)", type: "boolean", description: "A step whose conclusion was dropped." },
  ],
  states: ["data-state=open|closed", "data-active", "data-discarded (step)"],
  tokens: ["foreground", "muted-foreground", "border", "card", "ai", "ai-muted", "ai-border", "ring", "font-mono", "text-caption"],
  motion: ["enter-content", "release", "hover"],
  accessibility: {
    role: "button + list",
    keyboard: [{ keys: "Enter / Space", action: "Expands or collapses the steps" }],
    notes: [
      "Durations are spoken in words (\"12 seconds\"); timecodes carry a spoken label.",
      "Discarded steps say so in text, not only with a strike-through.",
      "The trigger is aria-busy while active.",
      "A NaN or infinite duration shows \"Reasoning\" instead of a duration; such a step time is not shown.",
    ],
  },
  registryDependencies: ["utils", "icons", "time", "elapsed"],
  dependencies: ["radix-ui"],
  example: `<Reasoning duration={12_400} conclusion="Keep the cookie name; move parsing into one helper">
  <ReasoningStep title="Both routes parse the cookie" at={1_200}>login.tsx and account.tsx duplicate the logic.</ReasoningStep>
  <ReasoningStep title="Rename the cookie" at={5_800} discarded>Would sign everyone out.</ReasoningStep>
  <ReasoningStep title="Extract readSessionCookie()" at={9_100} />
</Reasoning>`,
});
