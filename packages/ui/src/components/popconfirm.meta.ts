import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Popconfirm",
  slug: "popconfirm",
  kind: "core",
  group: "Overlays",
  summary: "A small confirm anchored to its trigger (\"Remove this member? · Cancel · Remove\") for low-stakes destructive actions in tables and lists.",
  use: ["Removing a row, a member, a webhook"],
  avoid: ["Irreversible or high-stakes actions: use AlertDialog", "Actions that can be undone: act and offer Undo in a toast"],
  parts: [
    { name: "Popconfirm", slot: "popconfirm", description: "The popover, role=alertdialog." },
    { name: "title / description", slot: "popconfirm-title / popconfirm-description", description: "" },
    { name: "actions", slot: "popconfirm-actions", description: "Cancel and confirm." },
  ],
  variants: [

  ],
  props: [
    { name: "children", type: "ReactElement", description: "The trigger." },
    { name: "title", type: "ReactNode", description: "The question." },
    { name: "description", type: "ReactNode", description: "" },
    { name: "confirmLabel / cancelLabel", type: "string", default: "\"Confirm\" / \"Cancel\"", description: "Say what it does: \"Remove\"." },
    { name: "onConfirm", type: "() => void | Promise", description: "A promise keeps it open with a pending button." },
    { name: "onCancel", type: "() => void", description: "" },
    { name: "destructive", type: "boolean", default: "true", description: "" },
    { name: "open / defaultOpen / onOpenChange", type: "", description: "" },
    { name: "side / align", type: "", description: "Default top / center." },
  ],
  states: ["data-state", "data-side"],
  tokens: ["popover", "border", "destructive", "foreground", "muted-foreground", "z-popover"],
  motion: ["enter-popover", "exit-popover"],
  accessibility: {
    role: "alertdialog",
    keyboard: [
      { keys: "Enter / Space", action: "On the trigger: opens, focus on Cancel" },
      { keys: "Escape", action: "Cancels and returns focus to the trigger" },
      { keys: "Tab", action: "Cancel, then confirm" },
    ],
    notes: ["Focus starts on Cancel, the safe choice.", "Named by its title and described by its description."],
  },
  registryDependencies: ["button", "icons", "surface"],
  dependencies: ["radix-ui"],
  example: "<Popconfirm title=\"Remove Ana from the team?\" confirmLabel=\"Remove\" onConfirm={() => remove(ana.id)}>\n  <Button variant=\"ghost\" size=\"sm\">Remove</Button>\n</Popconfirm>",
});
