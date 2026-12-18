import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Toast",
  slug: "toast",
  kind: "core",
  group: "Feedback",
  summary: "A brief, non-blocking message about something that just happened.",
  use: ["Confirming a background result: saved, copied, run finished"],
  avoid: [
    "Anything the user must act on: use Approval or Dialog",
    "Errors in a form: put them on the field",
    "Long-running progress: show it where the work is",
  ],
  parts: [
    { name: "Toaster", slot: "toast-viewport", description: "The stack. Mount once." },
    { name: "toast()", slot: "toast", description: "Imperative call that shows one toast." },
    { name: "ToastTitle", slot: "toast-title", description: "The message." },
    { name: "ToastDescription", slot: "toast-description", description: "Detail line." },
    { name: "ToastAction", slot: "toast-action", description: "One optional action." },
    { name: "ToastClose", slot: "toast-close", description: "Dismiss button." },
    { name: "(icon)", slot: "toast-icon", description: "The optional title icon." },
  ],
  variants: [{ name: "tone", values: ["neutral", "success", "danger", "ai"], default: "neutral" }],
  props: [
    { name: "icon", type: "React.ReactNode", description: "Icon before the title, from any source; replaces the tone dot and takes the tone colour. Decorative." },
    { name: "duration", type: "number", default: "5000", description: "ms before closing; pauses on hover and focus. Infinity keeps it open; NaN, 0 or negative uses 5000." },
    { name: "action", type: "{ label, altText, onClick }", description: "One action; altText describes the alternative path." },
    { name: "priority", type: "\"foreground\" | \"background\"", default: "\"background\"", description: "Assertive or polite announcement." },
    { name: "labels", type: "Partial<ToasterLabels>", description: "On Toaster, every string, for translation: the region name and the close button (label wins). Defaults in defaultToasterLabels." },
  ],
  states: ["data-state=open|closed", "data-swipe", "data-tone"],
  tokens: ["popover", "popover-foreground", "border", "success", "destructive", "ai", "muted-foreground", "primary", "shadow-lg", "z-toast"],
  motion: ["enter-toast", "exit-toast", "hover", "release", "reveal"],
  accessibility: {
    role: "status",
    keyboard: [
      { keys: "F8", action: "Moves focus to the toast stack" },
      { keys: "Escape", action: "Dismisses the focused toast" },
    ],
    notes: ["Timers pause while hovered or focused.", "Never put the only path to an action inside a toast.", "At most five toasts show: a sixth drops the oldest one without an action; toasts with an action stay until they close.", "The stack sits at the bottom end corner and swipes away towards it, mirrored in right-to-left (direction from LocaleProvider)."],
  },
  registryDependencies: ["utils", "icons", "icon"],
  dependencies: ["radix-ui"],
  example: `toast("Copied", { description: "npx kairos-ds init" })`,
});
