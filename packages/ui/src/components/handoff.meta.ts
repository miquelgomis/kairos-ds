import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Handoff",
  slug: "handoff",
  kind: "agent",
  group: "Trust & control",
  summary: "Who has the controls right now. The agent drives quietly; when it needs the person to take over, the banner becomes the moment; while the person drives, they can give control back.",
  use: [
    "Browser and computer-use agents that share a screen with the person",
    "Sign-ins, captchas, payments or judgment calls the agent must not do itself",
  ],
  avoid: [
    "A yes/no decision the agent can carry out: use Approval",
    "Stopping a run: use Interrupt",
  ],
  parts: [
    { name: "Handoff", slot: "handoff", description: "Region named \"Control\"; data-state." },
    { name: "Handoff (part)", slot: "handoff-title", description: "\"The agent is in control\" / \"needs you to take over\" / \"You are in control\" with elapsed time." },
    { name: "Handoff (part)", slot: "handoff-reason", description: "Why control is changing hands." },
    { name: "Handoff (part)", slot: "handoff-take-over", description: "Outline while the agent drives, primary when it asks." },
    { name: "Handoff (part)", slot: "handoff-give-back", description: "Returns control to the agent." },
    { name: "Handoff (icon)", slot: "handoff-icon", description: "The glyph host while the person is in control." },
  ],
  variants: [{ name: "state", values: ["agent", "requested", "human"], default: "agent" }],
  props: [
    { name: "labels", type: "Partial<HandoffLabels>", description: "Every string, for translation: agent (default agentName), headlines and announcements per state, control, waiting/for before the timer, and the two actions (agentName, takeOverLabel and giveBackLabel still win). Defaults in defaultHandoffLabels." },
    { name: "state", type: "\"agent\" | \"requested\" | \"human\"", description: "Controlled." },
    { name: "agentName", type: "string", default: "\"The agent\"", description: "Display name." },
    { name: "reason", type: "ReactNode", description: "Why control changes hands." },
    { name: "since", type: "Date | number", description: "When the current state began." },
    { name: "onTakeOver / onGiveBack", type: "() => void", description: "Actions." },
    { name: "takeOverLabel / giveBackLabel", type: "string", default: "\"Take over\" / \"Give back to agent\"", description: "Button text." },
    { name: "actions", type: "ReactNode", description: "Extra controls, e.g. Stop." },
    { name: "icon", type: "ReactNode", description: "Replaces the hand glyph shown while the person is in control. Any icon source." },
  ],
  states: ["data-state=agent|requested|human"],
  tokens: ["ai", "ai-muted", "ai-border", "moment-muted", "moment-border", "primary", "card", "foreground", "muted-foreground", "text-caption"],
  motion: ["morph", "snap-in"],
  accessibility: {
    role: "region named \"Control\"",
    keyboard: [{ keys: "Tab", action: "Reaches Take over or Give back" }],
    notes: [
      "Every change of controller is announced; a request is announced on first render too.",
      "State is in the headline text, not only the colour of the rule.",
    ],
  },
  registryDependencies: ["utils", "icons", "status", "announce", "button", "elapsed"],
  dependencies: [],
  example: `<Handoff state={state} agentName="Shopper" reason="The store needs you to sign in." onTakeOver={takeOver} onGiveBack={giveBack} />`,
});
