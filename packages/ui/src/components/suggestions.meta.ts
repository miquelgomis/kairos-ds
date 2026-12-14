import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Suggestions",
  slug: "suggestions",
  kind: "agent",
  group: "Conversation",
  summary: "Prompts the person can send with one press: follow-ups under an answer or starters in an empty chat.",
  use: ["Follow-up questions after an answer", "Starter prompts in an empty conversation"],
  avoid: ["Actions with side effects: use buttons in MessageActions", "More than five or six at once: it stops being a suggestion"],
  parts: [
    { name: "Suggestions", slot: "suggestions", description: "A toolbar with one tab stop." },
    { name: "Suggestion", slot: "suggestion", description: "One prompt; a button, or your element with asChild." },
    { name: "Suggestion (icon)", slot: "suggestion-icon", description: "The leading icon of a suggestion." },
  ],
  variants: [{ name: "layout", values: ["inline", "list"], default: "inline", description: "Wrapping chips, or full-width rows with a send arrow." }],
  props: [
    { name: "onSelect", type: "(value: string) => void", description: "Receives the chosen suggestion." },
    { name: "label", type: "string", default: "\"Suggested prompts\"", description: "Toolbar name." },
    { name: "value (Suggestion)", type: "string", description: "Sent to onSelect; defaults to the text." },
    { name: "asChild (Suggestion)", type: "boolean", default: "false", description: "Render a link or custom element with suggestion styles." },
    { name: "icon (Suggestion)", type: "ReactNode", description: "Leading icon from any source (SVG, data-icon span, <img>). Decorative." },
  ],
  states: ["data-layout"],
  tokens: ["card", "foreground", "muted-foreground", "border", "input", "accent", "accent-foreground", "ring"],
  motion: ["snap-in", "press", "hover"],
  accessibility: {
    role: "toolbar",
    keyboard: [
      { keys: "Tab", action: "Enters the set at the last focused suggestion, then leaves it" },
      { keys: "Arrow keys", action: "Move between suggestions, wrapping (mirrored in right-to-left)" },
      { keys: "Home / End", action: "First / last suggestion" },
      { keys: "Enter / Space", action: "Sends the suggestion" },
    ],
    notes: ["Roving tabindex: the whole set is one tab stop.", "aria-orientation follows the layout."],
  },
  registryDependencies: ["utils", "icons", "slot"],
  dependencies: ["class-variance-authority"],
  example: `<Suggestions onSelect={send}>
  <Suggestion>Update the failing test</Suggestion>
  <Suggestion>Explain the change</Suggestion>
</Suggestions>`,
});
