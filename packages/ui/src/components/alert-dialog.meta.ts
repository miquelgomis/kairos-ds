import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Alert Dialog",
  slug: "alert-dialog",
  kind: "core",
  group: "Overlays",
  summary: "A modal confirmation that interrupts until the person chooses: confirm or cancel.",
  use: ["Confirming an irreversible or costly action: delete, revoke, overwrite, spend", "Leaving with unsaved work"],
  avoid: [
    "Approving an agent's proposed action: use Approval inline, where the context is",
    "Anything that can be undone: do it and offer Undo in a Toast",
    "Forms or tasks: use Dialog",
  ],
  parts: [
    { name: "AlertDialog", slot: "alert-dialog", description: "State root." },
    { name: "AlertDialogTrigger", slot: "alert-dialog-trigger", description: "Opens it." },
    { name: "AlertDialogContent", slot: "alert-dialog-content", description: "The surface (role=alertdialog). Not dismissed by clicking outside." },
    { name: "AlertDialogOverlay", slot: "alert-dialog-overlay", description: "The scrim." },
    { name: "AlertDialogHeader", slot: "alert-dialog-header", description: "Media, title and description." },
    { name: "AlertDialogMedia", slot: "alert-dialog-media", description: "Optional icon tile." },
    { name: "AlertDialogTitle", slot: "alert-dialog-title", description: "The question, in the display face (heading-3). Required." },
    { name: "AlertDialogDescription", slot: "alert-dialog-description", description: "The consequence, stated plainly. Required." },
    { name: "AlertDialogFooter", slot: "alert-dialog-footer", description: "Actions." },
    { name: "AlertDialogCancel", slot: "alert-dialog-cancel", description: "Safe choice; receives initial focus." },
    { name: "AlertDialogAction", slot: "alert-dialog-action", description: "The confirming choice." },
  ],
  variants: [
    { name: "size", values: ["default", "sm"], default: "default", description: "On AlertDialogContent: sm is narrow with equal-width actions." },
    { name: "variant", values: ["primary", "destructive", "outline", "secondary", "ghost"], default: "primary", description: "On AlertDialogAction / Cancel: button style." },
  ],
  props: [
    { name: "open / defaultOpen", type: "boolean", description: "Open state." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Open state handler." },
  ],
  states: ["data-state=open|closed", "data-size"],
  tokens: ["popover", "popover-foreground", "ink", "border", "raised", "muted-foreground", "font-display", "text-heading-3", "shadow-lg", "radius-3xl", "z-overlay", "z-modal"],
  motion: ["enter-overlay", "exit-overlay"],
  accessibility: {
    role: "alertdialog",
    keyboard: [
      { keys: "Tab / Shift+Tab", action: "Cycles focus between the actions" },
      { keys: "Escape", action: "Cancels and closes" },
      { keys: "Enter / Space", action: "Activates the focused action" },
    ],
    notes: [
      "Focus starts on Cancel so a stray Enter never confirms.",
      "Title and description are wired to aria-labelledby and aria-describedby.",
      "Name the action with its verb and object (\"Delete 3 runs\"), never \"OK\".",
    ],
  },
  registryDependencies: ["utils", "button"],
  dependencies: ["radix-ui", "class-variance-authority"],
  example: `<AlertDialog>\n  <AlertDialogTrigger asChild><Button variant="outline">Revoke key</Button></AlertDialogTrigger>\n  <AlertDialogContent>\n    <AlertDialogHeader>\n      <AlertDialogTitle>Revoke the production API key?</AlertDialogTitle>\n      <AlertDialogDescription>Agents using it stop working immediately. This cannot be undone.</AlertDialogDescription>\n    </AlertDialogHeader>\n    <AlertDialogFooter>\n      <AlertDialogCancel>Keep key</AlertDialogCancel>\n      <AlertDialogAction variant="destructive">Revoke key</AlertDialogAction>\n    </AlertDialogFooter>\n  </AlertDialogContent>\n</AlertDialog>`,
});
