import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Fab",
  slug: "fab",
  kind: "core",
  group: "Actions",
  summary: "A floating action button for the one main action on a mobile screen (compose, add, contact us), extended with a label or icon-only, and SpeedDial for a short stack of labelled actions.",
  use: ["Mobile web apps with one dominant action", "A contact or WhatsApp bubble on a local business site"],
  avoid: ["Desktop layouts with room for a toolbar: use a Button", "Several equal actions: use a toolbar or a menu"],
  parts: [
    { name: "Fab", slot: "fab", description: "The button; data-extended when labelled." },
    { name: "SpeedDial", slot: "speed-dial", description: "Root; data-state open or closed." },
    { name: "toggle", slot: "speed-dial-toggle", description: "aria-expanded." },
    { name: "list", slot: "speed-dial-list", description: "" },
    { name: "action", slot: "speed-dial-action", description: "A labelled action (button or link)." },
  ],
  variants: [
    { name: "tone", values: ["primary", "secondary"], default: "primary" },
    { name: "placement", values: ["bottom-end", "bottom-start", "bottom-center"], default: "bottom-end" },
    { name: "position", values: ["fixed", "static"], default: "fixed" },
  ],
  props: [
    { name: "icon", type: "ReactNode", description: "Any icon source." },
    { name: "label", type: "ReactNode", description: "Visible text (extended FAB); without it, aria-label is required." },
    { name: "asChild", type: "boolean", default: "false", description: "Render a link." },
    { name: "actions (SpeedDial)", type: "{ label, icon, onSelect?, href? }[]", description: "" },
    { name: "label (SpeedDial)", type: "string", default: "\"Quick actions\"", description: "Toggle name." },
    { name: "open / defaultOpen / onOpenChange (SpeedDial)", type: "", description: "" },
  ],
  states: ["data-extended", "data-state=open|closed", "aria-expanded"],
  tokens: ["primary", "primary-foreground", "primary-hover", "popover", "border", "ring", "z-header"],
  motion: ["press", "snap-in", "release"],
  accessibility: {
    role: "button",
    keyboard: [
      { keys: "Enter / Space", action: "Activates; on SpeedDial opens the actions" },
      { keys: "Arrow up / down", action: "Move between actions" },
      { keys: "Escape", action: "Closes and returns focus to the toggle" },
    ],
    notes: ["Icon-only FABs warn in development without an accessible name.", "Positioned with safe-area insets so it clears the iPhone home indicator.", "SpeedDial actions always show their label, not only on hover."],
  },
  registryDependencies: ["icons", "icon", "slot"],
  dependencies: [],
  example: "<Fab icon={<Plus />} aria-label=\"New message\" />\n<Fab icon={<MessageCircle />} label=\"Chat with us\" tone=\"secondary\" placement=\"bottom-start\" />",
});
