import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Checkpoint",
  slug: "checkpoint",
  kind: "agent",
  group: "Execution",
  summary: "A marker in a run that can be returned to. Restoring discards later work, so it asks once, inline, with the consequence in view.",
  use: [
    "Snapshots an agent takes before risky edits",
    "Letting a person roll a session back to a known-good point",
  ],
  avoid: [
    "Undoing a single reversible action: offer Undo instead",
    "Version history of one file: use ArtifactVersions",
  ],
  parts: [
    { name: "Checkpoint", slot: "checkpoint", description: "Group labelled by its label; data-state." },
    { name: "Checkpoint (part)", slot: "checkpoint-restore", description: "Ghost button that opens the confirm step." },
    { name: "Checkpoint (part)", slot: "checkpoint-confirm", description: "Inline confirmation with the consequence." },
    { name: "Checkpoint (part)", slot: "checkpoint-confirm-restore", description: "Primary button: the human decision." },
    { name: "Checkpoint (part)", slot: "checkpoint-cancel", description: "Keeps the current state." },
    { name: "Checkpoint (part)", slot: "checkpoint-record", description: "\"Restored\" once done." },
  ],
  variants: [{ name: "state", values: ["idle", "confirming", "restoring", "restored"], default: "idle" }],
  props: [
    { name: "labels", type: "Partial<CheckpointLabels>", description: "Every string, for translation: the Checkpoint tag, restore button (restoreLabel still wins), states, the confirm step and announcements. Defaults in defaultCheckpointLabels." },
    { name: "label", type: "ReactNode", description: "What the state was: \"Before editing session.ts\"." },
    { name: "at", type: "number", description: "ms from run start; shown as a timecode." },
    { name: "consequence", type: "ReactNode", description: "What restoring throws away." },
    { name: "onRestore", type: "() => void | Promise<void>", description: "Restore. A promise keeps the restoring state until it settles; a rejection returns to idle." },
    { name: "state / onStateChange", type: "\"idle\" | \"confirming\" | \"restoring\" | \"restored\"", description: "Optional control of the state machine." },
    { name: "restoreLabel", type: "string", default: "\"Restore to here\"", description: "Button text." },
    { name: "restoreIcon", type: "ReactNode", description: "Replaces the restore glyph on the button. Any icon source." },
  ],
  states: ["data-state=idle|confirming|restoring|restored"],
  tokens: ["foreground", "muted-foreground", "ai", "moment-muted", "moment-border", "primary", "font-display", "font-mono", "text-heading-4", "text-caption"],
  motion: ["snap-in", "press"],
  accessibility: {
    role: "group",
    keyboard: [
      { keys: "Enter / Space", action: "Open the confirm step; focus moves to Restore" },
      { keys: "Escape", action: "Cancel; focus returns to Restore to here" },
    ],
    notes: [
      "Focus moves only in response to the person's own action, and always comes back, also when onRestore rejects.",
      "The restore result is announced.",
    ],
  },
  registryDependencies: ["utils", "icons", "time", "announce", "button"],
  dependencies: [],
  example: `<Checkpoint label="Before editing session.ts" at={72400} consequence="3 file edits and 1 command after this point are discarded." onRestore={restore} />`,
});
