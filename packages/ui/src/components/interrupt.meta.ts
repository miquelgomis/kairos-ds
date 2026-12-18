import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Interrupt",
  slug: "interrupt",
  kind: "agent",
  group: "Trust & control",
  summary: "The person's hand on the brake: a persistent Stop / Pause / Steer control for a running agent, with Escape to stop from anywhere, and a paused state that waits on the person.",
  use: [
    "Any agent run longer than a few seconds",
    "Agents that act in the world: browse, buy, send, deploy",
  ],
  avoid: [
    "Cancelling a short request inside a prompt box: PromptInput already swaps Send for Stop",
    "More than one on screen: one run, one brake",
  ],
  parts: [
    { name: "Interrupt", slot: "interrupt", description: "Region \"Agent controls\"; data-status." },
    { name: "Interrupt (part)", slot: "interrupt-activity", description: "What the agent is doing, or \"Paused, waiting for you\"." },
    { name: "Interrupt (part)", slot: "interrupt-steer", description: "Opens the steer field." },
    { name: "Interrupt (part)", slot: "interrupt-steer-form", description: "Inline instruction sent without stopping." },
    { name: "Interrupt (part)", slot: "interrupt-pause", description: "Outline button." },
    { name: "Interrupt (part)", slot: "interrupt-resume", description: "Primary button while paused." },
    { name: "Interrupt (part)", slot: "interrupt-stop", description: "Outline button with the Esc hint." },
  ],
  variants: [{ name: "status", values: ["running", "paused", "stopping", "stopped"], default: "running" }],
  props: [
    { name: "labels", type: "Partial<InterruptLabels>", description: "Every string, for translation: button words, status lines, after(ms) for the stopped record (default uses formatDuration), the steer field and announcements. Defaults in defaultInterruptLabels." },
    { name: "status", type: "\"running\" | \"paused\" | \"stopping\" | \"stopped\"", description: "Controlled." },
    { name: "activity", type: "ReactNode", description: "Current activity in a few words." },
    { name: "startedAt / pausedAt", type: "Date | number", description: "Elapsed run time / time paused." },
    { name: "duration", type: "number", description: "Total ms once stopped." },
    { name: "onStop / onPause / onResume", type: "() => void", description: "Controls. Pause is shown only when onPause is set." },
    { name: "onSteer", type: "(instruction: string) => void", description: "Shows Steer." },
    { name: "escapeAction", type: "\"stop\" | \"pause\" | \"none\"", default: "\"stop\"", description: "What Escape does page-wide while running or paused." },
  ],
  states: ["data-status=running|paused|stopping|stopped"],
  tokens: ["card", "ai-border", "moment-muted", "moment-border", "primary", "foreground", "muted-foreground", "input", "ring", "text-caption"],
  motion: ["morph", "snap-in", "enter-content", "press"],
  accessibility: {
    role: "region named \"Agent controls\"",
    keyboard: [
      { keys: "Escape (anywhere)", action: "Stop the agent (or pause, per escapeAction). Ignored while typing in another field or when a dialog, menu, listbox or popover is open." },
      { keys: "Enter (steer field)", action: "Send the instruction; focus returns to Steer" },
      { keys: "Escape (steer field)", action: "Close the field without stopping the agent" },
    ],
    notes: [
      "Escape is left to whatever is open first: a dialog, alertdialog or menu, an open listbox or expanded combobox, or any open popover (Select, Popover, DropdownMenu, Tooltip).",
      "The shortcut is exposed with aria-keyshortcuts and a visible Kbd hint.",
      "Pause, resume and stop are announced; the paused state is the human moment and uses the moment frame.",
    ],
  },
  registryDependencies: ["utils", "icons", "status", "time", "announce", "button", "elapsed", "kbd"],
  dependencies: [],
  example: `<Interrupt status={status} activity="Comparing offers on 3 stores" startedAt={start} onStop={stop} onPause={pause} onResume={resume} onSteer={steer} />`,
});
