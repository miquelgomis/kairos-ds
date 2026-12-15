import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "FileList",
  slug: "file-list",
  kind: "core",
  group: "Data display",
  summary: "A list of files, each with a glyph for its kind, the name with its extension always visible, size, status, progress and actions.",
  use: ["Attachments, uploads in progress, a folder's documents, exports to download"],
  avoid: ["Uploads that show elapsed time and rate: FileUpload's FileUploadItem", "Image grids: use ImageUpload or Gallery"],
  parts: [
    { name: "FileList", slot: "file-list", description: "The list." },
    { name: "FileListItem", slot: "file-list-item", description: "One file." },
    { name: "FileTypeIcon", slot: "file-type-icon", description: "Glyph for a category: image, video, audio, pdf, doc, sheet, archive, code, other." },
    { name: "FileListAction", slot: "file-list-action", description: "A small button for extra actions." },
  ],
  variants: [{ name: "status", values: ["idle", "queued", "uploading", "processing", "done", "error"], default: "idle", description: "On FileListItem." }],
  props: [
    { name: "icon (FileListItem)", type: "ReactNode", description: "Replaces the file-kind glyph with any icon. Sized to 20px." },
    { name: "name, size, type", type: "string, number, string", description: "The file; type and extension pick the glyph." },
    { name: "category", type: "FileCategory", description: "Overrides detection." },
    { name: "loaded", type: "number", description: "Bytes sent while uploading." },
    { name: "thumbnail", type: "string", description: "Preview image instead of the glyph." },
    { name: "href", type: "string", description: "Name links to the file; a download button appears when done." },
    { name: "onRemove / onRetry / actions", type: "() => void / ReactNode", description: "Actions." },
    { name: "meta", type: "ReactNode", description: "Extra detail after size." },
    { name: "labels", type: "Partial<FileListItemLabels>", description: "FileListItem: every string, for translation: status texts, progress(sent, total), action names, progress bar name and valueText(percent, sent, total), removed announcement. Sizes and percentages in the locale. Defaults in defaultFileListItemLabels." },
  ],
  states: ["data-status", "data-category"],
  tokens: ["card", "border", "raised", "muted-foreground", "foreground", "destructive", "accent"],
  motion: ["layout", "loading", "hover", "press"],
  accessibility: {
    role: "list",
    keyboard: [{ keys: "Tab", action: "Through name links and actions" }],
    notes: [
      "Progress is a progressbar with bytes in aria-valuetext; processing is indeterminate.",
      "Removing announces and moves focus to the next row's remove button.",
      "getFileCategory() and getExtension() are exported.",
    ],
  },
  registryDependencies: ["utils", "icons", "slot", "announce", "format", "locale-provider"],
  dependencies: [],
  example: `<FileList>\n  <FileListItem name="q3-report.pdf" size={4_800_000} status="done" href="/files/q3-report.pdf" onRemove={remove} />\n  <FileListItem name="logo.svg" type="image/svg+xml" size={12_000} status="uploading" loaded={6_000} />\n</FileList>`,
});
