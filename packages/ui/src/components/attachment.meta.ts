import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Attachment",
  slug: "attachment",
  kind: "agent",
  group: "Conversation",
  summary: "A file or image attached to a prompt or a message, with preview, size, upload progress, errors and removal.",
  use: ["Files queued under a prompt before sending", "Files and images inside a sent message"],
  avoid: ["Picking files in a form: use FileUpload", "Composer attachments: PromptInputAttachments renders these for you", "Files in sent messages: use MessageAttachments"],
  parts: [
    { name: "Attachments", slot: "attachments", description: "The list (<ul>); receives focus if the last item is removed." },
    { name: "Attachment", slot: "attachment", description: "One item (<li>)." },
    { name: "Attachment (preview)", slot: "attachment-preview", description: "Image thumbnail or file-type mark." },
    { name: "Attachment (name)", slot: "attachment-name", description: "File name, truncated with a title." },
    { name: "Attachment (meta)", slot: "attachment-meta", description: "Type and size, progress, or the error." },
    { name: "Attachment (progress)", slot: "attachment-progress", description: "Hairline progressbar while uploading." },
    { name: "Attachment (remove)", slot: "attachment-remove", description: "Remove button." },
    { name: "Attachment (retry)", slot: "attachment-retry", description: "Retry after a failed upload." },
  ],
  variants: [{ name: "variant", values: ["chip", "tile"], default: "chip", description: "Chip for prompts; tile shows the image itself in messages." }],
  props: [
    { name: "name", type: "string", description: "File name." },
    { name: "size", type: "number", description: "Bytes, printed as \"2.4 MB\"." },
    { name: "type", type: "string", description: "MIME type." },
    { name: "previewUrl", type: "string", description: "Image preview URL." },
    { name: "status", type: "\"uploading\" | \"ready\" | \"error\"", default: "\"ready\"", description: "Upload state." },
    { name: "progress", type: "number", description: "0–1. Omit when the length is unknown." },
    { name: "error", type: "string", description: "Why it failed." },
    { name: "onRemove / onRetry", type: "() => void", description: "Show remove and retry controls." },
    { name: "actions", type: "ReactNode", description: "Extra controls before remove, e.g. the composer's alt-text editor." },
    { name: "formatBytes(n)", type: "function", description: "Byte formatter used for sizes." },
    { name: "icon", type: "ReactNode", description: "Replaces the file-type tile for non-image files. Any icon source: SVG, an icon font span with data-icon, or <img>." },
    { name: "labels", type: "Partial<AttachmentLabels>", description: "Every string, for translation: status meta (uploadingPercent with a locale percentage), size(bytes), retry, remove, progress name, announcements. Attachments takes labels.list. Defaults in defaultAttachmentLabels." },
  ],
  states: ["data-status=uploading|ready|error", "data-variant"],
  tokens: ["card", "card-foreground", "border", "foreground", "muted-foreground", "destructive", "ai", "accent", "accent-foreground", "ring", "text-caption", "text-label"],
  motion: ["snap-in", "layout", "loading", "press", "hover"],
  accessibility: {
    role: "listitem",
    keyboard: [
      { keys: "Tab", action: "Moves between remove and retry controls" },
      { keys: "Enter / Space (remove)", action: "Removes the file; focus moves to the neighbouring file, the list, or the composer's field" },
      { keys: "Enter / Space (retry)", action: "Retries the upload; focus stays on this file" },
    ],
    notes: [
      "Progress is a labelled progressbar with a percentage, never a spinner.",
      "Finished uploads, failures and removals are announced once through the shared live region.",
      "Remove buttons are named per file: \"Remove report.pdf\".",
      "previewUrl goes through sanitizeImageSrc: an unsafe URL shows the file tile instead. A NaN progress reads as unknown, never \"NaN%\".",
    ],
  },
  registryDependencies: ["utils", "icons", "announce"],
  dependencies: ["class-variance-authority"],
  example: `<Attachments>
  <Attachment name="trace.log" size={48_200} status="uploading" progress={0.42} onRemove={remove} />
  <Attachment name="screenshot.png" type="image/png" previewUrl={url} size={312_000} onRemove={remove} />
</Attachments>`,
});
