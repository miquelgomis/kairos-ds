import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Human call",
  slug: "human-call",
  kind: "agent",
  group: "Trust & control",
  summary:
    "A phone call placed to get a person's decision: who is called, what they hear, the keys they can press, and where the call stands. Provider-neutral; CallHuman is the reference integration (fromCallHuman).",
  use: [
    "An agent or an app phones a person for a decision and waits for the answer: approve a purchase, confirm a booking, acknowledge an alert",
    "The person is not at the screen, the decision is urgent, or they are outside your product (a customer, a supplier, an on-call engineer)",
    "One-way calls that read a code or an alert aloud (variant=\"notification\")",
    "Showing a provider's result, live or after the fact: pass fromCallHuman(result, request) or map your own provider to the same props",
  ],
  avoid: [
    "The person is looking at the screen: use Approval, which is faster and leaves a record in place",
    "Open conversations with a voice agent: this shows one question with fixed options",
    "Printing confidential values: wrap them in [[…]] and the card shows a hidden-value chip instead",
    "Moving focus or toasting each status change: the card announces politely on its own",
  ],
  parts: [
    { name: "HumanCall", slot: "human-call", description: "Section that owns the call state. Without children it renders the full card from its props." },
    { name: "HumanCallRecipient", slot: "human-call-recipient", description: "Name, masked number (+34 ••• ••• 412) and country. Titles the section." },
    { name: "HumanCallStatus", slot: "human-call-status", description: "One calm line: Queued, Ringing… 12 s, On the call · 0:24, Answered by keypad: Confirm, No answer after 3 attempts · next try in 4 min, Failed, Canceled." },
    { name: "HumanCallMessage", slot: "human-call-message", description: "What is read aloud. [[…]] values render as a \"hidden value\" chip; the raw value never reaches the DOM." },
    { name: "HumanCallOptions", slot: "human-call-options", description: "The phone menu as keys 1–9 with labels and replies; submenus indented with key 0 to go back; the chosen option marked after the answer." },
    { name: "HumanCallTranscript", slot: "human-call-transcript", description: "What the person said when answering by voice. Collapsed by default." },
    { name: "HumanCallActions", slot: "human-call-actions", description: "Cancel call while queued or in progress; Call again or Try again after no answer or a failure. Renders nothing otherwise." },
    { name: "ConfidentialText", slot: "human-call-secret", description: "Renders text with [[…]] segments as hidden-value chips. Reusable anywhere such text appears." },
  ],
  variants: [
    { name: "variant", values: ["question", "notification"], default: "question", description: "A question offers options; a notification reads a message and ends at Delivered." },
    { name: "status", values: ["queued", "in_progress", "answered", "not_answered", "failed", "canceled"], default: "queued", description: "Same six values as CallHuman's call statuses." },
  ],
  props: [
    { name: "labels", type: "Partial<HumanCallLabels>", description: "Every string of the card and its parts, for translation: describe(call) and duration(ms) (default English helpers), headings, key names, status words, countdown(ms, fmt), answered(method, option), transcript and action labels. Part props like label and cancelLabel still win. Defaults in defaultHumanCallLabels." },
    { name: "status", type: "\"queued\" | \"in_progress\" | \"answered\" | \"not_answered\" | \"failed\" | \"canceled\"", description: "Where the call stands." },
    { name: "variant", type: "\"question\" | \"notification\"", default: "\"question\"", description: "Notification hides the menu and reads \"Delivered\" once answered." },
    { name: "to", type: "string", description: "E.164 number. Always shown masked." },
    { name: "recipientName", type: "string", description: "Who is called." },
    { name: "country", type: "string", description: "Shown next to the number; inferred from the calling code when omitted." },
    { name: "message", type: "string", description: "What is read aloud; [[…]] marks confidential values." },
    { name: "options", type: "HumanCallOption[]", description: "{ id?, label, reply?, options? }, up to 9 per menu, one submenu level." },
    { name: "optionId", type: "string | null", description: "Chosen option id; null when nothing was chosen." },
    { name: "optionLabel", type: "string | null", description: "Chosen option label, shown in the status line." },
    { name: "answerMethod", type: "\"keypad\" | \"voice\" | null", description: "How the person answered." },
    { name: "transcript", type: "string | null", description: "Speech-to-text of a voice answer." },
    { name: "attempt", type: "number", description: "Current or last attempt, from 1." },
    { name: "maxAttempts", type: "number", description: "Attempts in total (retries + 1)." },
    { name: "nextRetryAt", type: "Date | number", description: "When the next attempt is placed; shows a countdown." },
    { name: "phase", type: "\"ringing\" | \"connected\"", description: "While in progress. Inferred from startedAt / connectedAt; unknown reads \"Calling…\"." },
    { name: "startedAt", type: "Date | number", description: "When ringing began; drives the ringing timer." },
    { name: "connectedAt", type: "Date | number", description: "When the person picked up; drives the on-call clock." },
    { name: "error", type: "string", description: "Why a failed call failed: \"Failed: invalid number\"." },
    { name: "callId", type: "string", description: "Provider call id, shown in mono at the top right from sm up." },
    { name: "onCancel", type: "() => void", description: "Shows Cancel call while queued or in progress." },
    { name: "onRetry", type: "() => void", description: "Shows Call again / Try again after not_answered or failed." },
    { name: "announceChanges", type: "boolean", default: "true", description: "Politely announce each status change through the shared announcer." },
    { name: "fromCallHuman(result, request?)", type: "(call: CallHumanCall, request?: Partial<CallHumanCallRequest>) => HumanCallData", description: "Maps a CallHuman API, webhook or MCP result (plus the request you sent) to HumanCall props." },
    { name: "describeHumanCall(data)", type: "(data: HumanCallData) => string", description: "The status as one sentence, for logs and notifications." },
    { name: "splitConfidential / redactConfidential / maskPhone", type: "helpers", description: "Parse [[…]] segments, redact them for logs, mask a phone number." },
  ],
  states: [
    "data-status=queued|in_progress|answered|not_answered|failed|canceled",
    "data-variant=question|notification",
    "data-phase=ringing|connected (in progress only)",
    "data-chosen on the chosen option; data-on-path on the submenu that holds it",
    "aria-busy while queued or in progress",
  ],
  tokens: ["card", "border", "ai", "ai-muted", "ai-border", "raised", "muted-foreground", "highlight", "highlight-foreground", "destructive", "input", "font-display", "text-heading-4", "text-overline", "text-caption"],
  motion: ["morph", "snap-in", "enter-content", "release", "tick"],
  accessibility: {
    role: "region (section labelled by the recipient's name)",
    keyboard: [
      { keys: "Tab", action: "Reaches the transcript toggle, Cancel call and Call again in reading order" },
      { keys: "Enter / Space", action: "Toggles the transcript; activates the buttons" },
    ],
    notes: [
      "An invalid nextRetryAt, startedAt or connectedAt (NaN, Invalid Date) is treated as absent: no countdown or timer, never a RangeError.",
      "Never moves focus. Each status change is announced once, politely: \"Call to Marta Ruiz: Answered by voice: Approve\".",
      "Timers tick visually but are not announced; each <time> carries a spoken duration (\"24 seconds\").",
      "Confidential values are never rendered: the chip reads \"hidden value\" visually and \"confidential value, spoken but not stored\" to screen readers.",
      "The masked number is hidden from screen readers next to a name; they hear \"phone number ending in 4 1 2\" instead of bullets.",
      "Keys are announced as \"Key 1: Approve\"; the chosen option says \"Chosen\" in text, not by colour alone.",
    ],
  },
  registryDependencies: ["utils", "icons", "status", "time", "announce", "callhuman", "button", "elapsed", "kbd"],
  dependencies: ["radix-ui"],
  example: `// The person is not at the screen: the agent phones them.
const request = {
  to: "+34600111412",
  message: "Hi Marta, the office order from Paperline is €212.40. Should I place it?",
  options: [
    { id: "approve", label: "Approve", reply: "Thanks, I'll place it now." },
    { id: "decline", label: "Decline", reply: "Understood, I won't order it." },
  ],
};
const result = await callhuman.calls.create(request); // or the call_human MCP tool

<HumanCall {...fromCallHuman(result, request)} recipientName="Marta Ruiz" onCancel={cancel} onRetry={retry} />

// Or compose the parts yourself, with any provider:
<HumanCall status="in_progress" phase="connected" connectedAt={pickedUpAt} to="+34600111412" recipientName="Marta Ruiz" options={request.options}>
  <HumanCallRecipient />
  <HumanCallStatus />
  <HumanCallMessage>{request.message}</HumanCallMessage>
  <HumanCallOptions />
  <HumanCallActions />
</HumanCall>`,
});
