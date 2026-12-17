import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Sheet",
  slug: "sheet",
  kind: "core",
  group: "Overlays",
  summary: "A modal panel that slides in from an edge: side panels on desktop, a drag-to-close drawer on mobile.",
  use: [
    "Detail or edit panels next to a list: a run's settings, an order, a customer record",
    "Mobile navigation and filters (left or bottom)",
    "Mobile action drawers: side=\"bottom\" with its drag handle",
  ],
  avoid: ["Short confirmations: use Alert Dialog", "Persistent navigation on desktop: use Sidebar", "Small anchored choices: use Popover or Dropdown Menu"],
  parts: [
    { name: "Sheet", slot: "sheet", description: "State root (Dialog props)." },
    { name: "SheetTrigger", slot: "sheet-trigger", description: "Opens it." },
    { name: "SheetContent", slot: "sheet-content", description: "The panel (role=dialog), positioned by side." },
    { name: "SheetOverlay", slot: "sheet-overlay", description: "The scrim." },
    { name: "SheetHeader", slot: "sheet-header", description: "Title and description." },
    { name: "SheetTitle", slot: "sheet-title", description: "Accessible name. Required." },
    { name: "SheetDescription", slot: "sheet-description", description: "Accessible description." },
    { name: "SheetBody", slot: "sheet-body", description: "Padded middle region that takes the remaining height." },
    { name: "SheetFooter", slot: "sheet-footer", description: "Actions, pinned to the bottom." },
    { name: "SheetClose", slot: "sheet-close", description: "Closes it; also the corner button." },
  ],
  variants: [{ name: "side", values: ["right", "left", "top", "bottom"], default: "right", description: "Edge it enters from." }],
  props: [
    { name: "open / defaultOpen", type: "boolean", description: "Open state." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Open state handler." },
    { name: "showClose", type: "boolean", default: "true", description: "On SheetContent: corner close button." },
    { name: "swipeToClose", type: "boolean", default: "true", description: "On SheetContent, bottom only: show a drag handle; pulling down past 30% of the height (or flicking) closes." },
    { name: "labels", type: "Partial<SheetLabels>", description: "On SheetContent, every string, for translation: the close button's name. Defaults in defaultSheetLabels." },
  ],
  states: ["data-state=open|closed", "data-side=top|right|bottom|left", "data-dragging"],
  tokens: ["popover", "popover-foreground", "ink", "border", "foreground", "muted-foreground", "accent", "font-display", "text-heading-3", "shadow-lg", "radius-3xl", "z-overlay", "z-modal"],
  motion: ["enter-overlay", "exit-overlay", "layout"],
  accessibility: {
    role: "dialog",
    keyboard: [
      { keys: "Escape", action: "Closes the sheet" },
      { keys: "Tab / Shift+Tab", action: "Cycles focus inside the sheet" },
    ],
    notes: [
      "Focus moves in on open and returns to the trigger on close.",
      "The drag handle is pointer-only and hidden from assistive tech; Escape and the close button are the accessible equivalents.",
      "The slide distance is a multiple of the motion-tier enter distance, so reduced motion becomes a fade.",
      "Bottom sheets pad for the device safe area.",
    ],
  },
  registryDependencies: ["utils", "icons"],
  dependencies: ["radix-ui"],
  example: `<Sheet>\n  <SheetTrigger asChild><Button variant="outline">Run settings</Button></SheetTrigger>\n  <SheetContent side="right">\n    <SheetHeader>\n      <SheetTitle>Run settings</SheetTitle>\n      <SheetDescription>Applies to the next run.</SheetDescription>\n    </SheetHeader>\n    <SheetBody><Input aria-label="Run name" defaultValue="Nightly triage" /></SheetBody>\n    <SheetFooter><SheetClose asChild><Button>Save</Button></SheetClose></SheetFooter>\n  </SheetContent>\n</Sheet>`,
});
