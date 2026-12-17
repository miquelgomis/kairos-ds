import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Dialog",
  slug: "dialog",
  kind: "core",
  group: "Overlays",
  summary: "A modal surface that takes focus until it is dismissed.",
  use: ["A short task that must finish before the page continues"],
  avoid: [
    "Approving agent actions: use Approval inline, where the context is",
    "Messages that need no action: use Toast",
    "Long forms: use a page",
  ],
  parts: [
    { name: "Dialog", slot: "dialog", description: "State root." },
    { name: "DialogTrigger", slot: "dialog-trigger", description: "Opens the dialog." },
    { name: "DialogContent", slot: "dialog-content", description: "The modal surface (role=dialog)." },
    { name: "DialogOverlay", slot: "dialog-overlay", description: "The scrim." },
    { name: "DialogHeader", slot: "dialog-header", description: "Title and description." },
    { name: "DialogTitle", slot: "dialog-title", description: "Accessible name. Required." },
    { name: "DialogDescription", slot: "dialog-description", description: "Accessible description." },
    { name: "DialogFooter", slot: "dialog-footer", description: "Actions." },
    { name: "DialogClose", slot: "dialog-close", description: "Closes the dialog." },
  ],
  variants: [],
  props: [
    { name: "open / defaultOpen", type: "boolean", description: "Open state." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Open state handler." },
    { name: "showClose", type: "boolean", default: "true", description: "On DialogContent: corner close button." },
    { name: "labels", type: "Partial<DialogLabels>", description: "On DialogContent, every string, for translation: the close button's name. Defaults in defaultDialogLabels." },
  ],
  states: ["data-state=open|closed"],
  tokens: ["popover", "popover-foreground", "background", "border", "muted-foreground", "accent", "ink", "shadow-lg", "radius-3xl", "font-display", "z-overlay", "z-modal"],
  motion: ["enter-overlay", "exit-overlay", "hover", "release"],
  accessibility: {
    role: "dialog",
    keyboard: [
      { keys: "Escape", action: "Closes the dialog" },
      { keys: "Tab / Shift+Tab", action: "Cycles focus inside the dialog" },
    ],
    notes: ["Focus moves in on open and returns to the trigger on close.", "Always include a DialogTitle, visually hidden if needed."],
  },
  registryDependencies: ["utils", "icons"],
  dependencies: ["radix-ui"],
  example: `<Dialog>\n  <DialogTrigger asChild><Button variant="outline">Rename</Button></DialogTrigger>\n  <DialogContent>\n    <DialogHeader><DialogTitle>Rename run</DialogTitle></DialogHeader>\n    <Input defaultValue="Refactor auth" />\n    <DialogFooter><DialogClose asChild><Button>Save</Button></DialogClose></DialogFooter>\n  </DialogContent>\n</Dialog>`,
});
