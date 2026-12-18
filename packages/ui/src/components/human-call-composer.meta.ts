import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Human call composer",
  slug: "human-call-composer",
  kind: "agent",
  group: "Trust & control",
  summary:
    "A form to phone a person for a decision: number, message, options with keys 1–9, answer mode, language and retries. Returns a body shaped like CallHuman's POST /v1/calls and never calls an API itself.",
  use: [
    "Letting a person set up a call an agent or an automation will place: approvals, confirmations, alerts",
    "Reviewing and editing a call an agent drafted before it is placed (pass it as defaultValue)",
    "Admin tools that send a one-way voice message, such as a verification code (Just notify)",
  ],
  avoid: [
    "Placing calls from the browser with a secret key: send the payload to your server and call the provider there",
    "Open-ended conversations: a call here asks one question with fixed options",
    "Long menus: more than 9 options do not fit the keypad; ask a narrower question",
  ],
  parts: [
    { name: "HumanCallComposer", slot: "human-call-composer", description: "The form. Calls onSubmit with the payload after validating it." },
    { name: "Mark as confidential", slot: "human-call-composer-confidential", description: "Wraps the selected text of the message in [[…]], so it is spoken but not stored." },
    { name: "Character count", slot: "human-call-composer-count", description: "Spoken characters (message + labels + replies, markers excluded), against maxCharacters when set." },
    { name: "Options editor", slot: "human-call-composer-options", description: "Reorderable list (drag, or the move buttons) of up to 9 options; the key follows the position." },
  ],
  variants: [],
  props: [
    { name: "onSubmit", type: "(payload: CallHumanCallRequest) => void", description: "{ to, message, options?, answer_mode?, language, retries, retry_delay_seconds, metadata? }. Options and answer_mode are left out when only notifying." },
    { name: "defaultValue", type: "Partial<CallHumanCallRequest>", description: "Starting values, in the payload's own shape." },
    { name: "metadata", type: "Record<string, unknown>", description: "Passed through into the payload, e.g. your record id." },
    { name: "maxCharacters", type: "number", description: "Spoken characters the plan allows; above it the count turns red and submit is blocked." },
    { name: "languages", type: "{ value: string; label: string }[]", default: "callHumanLanguages (19)", description: "Languages offered in the select." },
    { name: "maxOptions", type: "number", default: "9", description: "Most options (keys 1–9)." },
    { name: "pending", type: "boolean", default: "false", description: "Busy state on the submit button while your server places the call." },
    { name: "submitLabel", type: "string", description: "Default \"Place call\", or \"Send message\" when only notifying." },
    { name: "labels", type: "Partial<HumanCallComposerLabels>", description: "Every string, for translation: field labels, placeholders, errors, option rows (keyLabel, removeKey…), answer modes and the submit words. Number functions take fmt for locale digits. Defaults in defaultHumanCallComposerLabels." },
    { name: "isE164 / normalizePhone", type: "(value: string) => boolean | string", description: "Phone validation helpers, exported for server-side checks." },
    { name: "wrapConfidential(text, start, end)", type: "=> { text, start, end }", description: "The pure function behind Mark as confidential." },
    { name: "optionIds(labels)", type: "(labels: string[]) => string[]", description: "Stable unique ids from labels: Approve → approve." },
  ],
  states: ["data-mode=question|notification", "aria-invalid on fields with errors"],
  tokens: ["card", "border", "input", "muted-foreground", "destructive", "primary", "primary-foreground", "text-label", "text-caption"],
  motion: ["hover", "release", "layout", "enter-content"],
  accessibility: {
    role: "form",
    keyboard: [
      { keys: "Tab", action: "Moves through number, message, Mark as confidential, the switch, each option's fields and buttons, answer mode, language, retries, submit" },
      { keys: "Space / Enter on a grip", action: "Lifts an option; arrows move it; Space drops; Escape cancels" },
      { keys: "Arrow keys", action: "Choose the answer mode; step the retry counts" },
      { keys: "Enter", action: "Submits from any text field" },
    ],
    notes: [
      "Submitting is ignored while pending, so Enter cannot place a second call. A [[ without its ]] (in the message, a label or a reply) is a validation error. defaultValue is held to the controls: retries 0–5, 1–60 minutes apart, and a language from the list (else English or the first offered).",
      "Errors are tied to their fields with aria-describedby and appear after a blur or a submit attempt; submit moves focus to the first invalid field.",
      "Mark as confidential keeps the selection (the button does not take focus on mouse down) and returns the caret to the message after wrapping.",
      "Option fields are named by key (\"Key 1 label\"), so the name follows the order after a move.",
      "Adding an option moves focus to its label; nothing else moves focus.",
    ],
  },
  registryDependencies: ["utils", "icons", "button", "field", "input", "input-group", "kbd", "number-field", "segmented-control", "select", "sortable-list", "switch", "textarea", "callhuman", "human-call"],
  dependencies: [],
  example: `<HumanCallComposer
  metadata={{ order: "PO-2291" }}
  maxCharacters={500}
  onSubmit={async (payload) => {
    // payload is CallHuman's POST /v1/calls body. Place the call on your server.
    await fetch("/api/calls", { method: "POST", body: JSON.stringify(payload) });
  }}
/>`,
});
