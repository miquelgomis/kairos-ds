import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "FileDropOverlay",
  slug: "file-drop-overlay",
  kind: "core",
  group: "Inputs",
  summary: "A layer that appears only while files are dragged over the window or a region, says \"Drop to attach\", and catches the drop.",
  use: ["Chat and inbox apps where a file can be dropped anywhere", "Large editors and boards"],
  avoid: ["A visible upload area: use Dropzone", "As the only way to add files: keep an attach button for keyboard and touch"],
  parts: [{ name: "FileDropOverlay", slot: "file-drop-overlay", description: "Fixed over the viewport, or absolute inside a positioned region." }],
  variants: [],
  props: [
    { name: "icon", type: "ReactNode", description: "Replaces the paperclip with any icon. Sized to 24px on a filled disc." },
    { name: "target", type: '"window" | RefObject<HTMLElement>', default: '"window"', description: "Where dragging shows it." },
    { name: "accept, maxSize, maxFiles, count, multiple", type: "as Dropzone", description: "Checks; refused types show while dragging." },
    { name: "onFilesAccepted / onFilesRejected", type: "functions", description: "Results." },
    { name: "title / hint / children", type: "ReactNode", default: '"Drop to attach"', description: "Content." },
  ],
  states: ["data-state=accept|partial|reject (absent when hidden)"],
  tokens: ["background", "foreground", "muted-foreground", "warning", "destructive", "z-overlay"],
  motion: ["fade-in", "enter-content"],
  accessibility: {
    keyboard: [{ keys: "Escape", action: "Hides the overlay during a drag" }],
    notes: [
      "aria-hidden: it is a pointer shortcut; the result is announced (\"2 files attached\").",
      "It prevents the browser from opening a file dropped outside a target.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce", "locale-provider", "dropzone"],
  dependencies: [],
  example: `<FileDropOverlay accept="image/*,.pdf" onFilesAccepted={attach} />`,
});
