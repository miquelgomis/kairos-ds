import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Dropzone",
  slug: "dropzone",
  kind: "core",
  group: "Inputs",
  summary: "A large area to drop, browse or paste files, which says while you drag which files will be refused and why.",
  use: ["The main way in for files: documents, datasets, attachments, imports", "Folder uploads (directory)"],
  avoid: ["Inline in a form row: use FileInput", "Images with order and alt text: use ImageUpload", "Profile pictures: use AvatarUpload", "Following each upload's progress: pair it with FileList or FileUpload"],
  parts: [
    { name: "Dropzone", slot: "dropzone", description: "The drop target; holds the hidden input." },
    { name: "(area)", slot: "dropzone-area", description: "The button that opens the picker; shows the drag state." },
    { name: "(preview)", slot: "dropzone-preview", description: "While dragging: each file type, accepted or refused with the reason." },
    { name: "DropzoneRejections", slot: "dropzone-rejections", description: "After a drop: refused files by name with reason; dismissable." },
  ],
  variants: [{ name: "size", values: ["sm", "md", "lg"], default: "md" }],
  props: [
    { name: "icon", type: "ReactNode", description: "Replaces the upload glyph with any icon (lucide, icon font, img). Sized to 20px on a raised disc." },
    { name: "accept", type: "string", description: "Types as for the native input: \".pdf,.csv,image/*\"." },
    { name: "maxSize / minSize", type: "number (bytes)", description: "Size limits; empty files are refused by default." },
    { name: "maxFiles", type: "number", description: "Most files, counting `count` already held." },
    { name: "multiple", type: "boolean", default: "true", description: "One file or many." },
    { name: "directory", type: "boolean", default: "false", description: "Pick a folder (webkitdirectory). Dropped folders are always read, keeping paths." },
    { name: "paste", type: 'boolean | "document"', default: "true", description: "Accept pasted files when focused, or anywhere on the page." },
    { name: "onFilesAccepted / onFilesRejected", type: "(files) / (rejections) => void", description: "Results of the checks." },
    { name: "showRejections", type: "boolean", default: "true", description: "List refused files under the area." },
    { name: "children", type: "ReactNode | ({ state, preview }) => ReactNode", description: "Custom content." },
  ],
  states: ["data-state=idle|accept|partial|reject|disabled", "data-invalid (area)"],
  tokens: ["input", "foreground", "raised", "muted-foreground", "warning", "destructive", "background", "border", "ring"],
  motion: ["hover", "release", "enter-content"],
  accessibility: {
    role: "button",
    keyboard: [
      { keys: "Enter / Space", action: "Open the file picker" },
      { keys: "Ctrl/Cmd + V", action: "Paste files from the clipboard" },
    ],
    notes: [
      "Browsers reveal only types and count while dragging; names and sizes are checked on drop, so the preview says \"checked on drop\" when it cannot tell.",
      "Results are announced once: \"2 files dropped. 1 not added. report.mov is not a type this accepts. Use PDF and CSV.\"",
      "Works inside Field: label, description and error are wired to the area.",
      "Helpers checkFiles, matchesAccept, describeAcceptedTypes, readDroppedFiles and useFileDrop are exported for custom controls.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce", "format", "field", "locale-provider", "file-upload"],
  dependencies: [],
  example: `<Dropzone accept=".pdf,.csv" maxSize={20_000_000} maxFiles={5} onFilesAccepted={upload} />`,
});
