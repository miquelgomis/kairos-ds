import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Editor image block",
  slug: "editor-image-block",
  kind: "core",
  group: "Editor",
  summary:
    "An image in a post: upload with progress in place, a caption, size and alignment, replace and remove, and alt text that is asked for until it is written or the image is marked decorative.",
  use: [
    "Images in the rich text editor (the imageBlock node uses it)",
    "Previewing a figure with its editing controls outside an editor",
  ],
  avoid: [
    "Galleries and product photos: use ImageUpload",
    "The post's cover: use CoverImagePicker",
  ],
  parts: [
    {
      name: "EditorImageBlock",
      slot: "editor-image-block",
      description:
        "The figure. data-state empty|uploading|ready|error, data-size, data-align.",
    },
    {
      name: "(toolbar)",
      slot: "editor-image-block-toolbar",
      description: "Size S/M/L, alignment, replace, remove.",
    },
    {
      name: "(alt)",
      slot: "editor-image-block-alt",
      description:
        '"Add alt text" warning pill (data-missing) or "Alt text"; opens a popover.',
    },
    {
      name: "(caption)",
      slot: "editor-image-block-caption",
      description: "Caption input (figcaption when read-only).",
    },
    {
      name: "(progress)",
      slot: "editor-image-block-progress",
      description: "Upload progressbar.",
    },
    {
      name: "ImageBlockExtension",
      slot: "(extension)",
      description:
        "Tiptap node `imageBlock`; uploads pasted and dropped files.",
    },
  ],
  variants: [
    {
      name: "size",
      values: ["small", "medium", "large"],
      default: "large",
    },
    {
      name: "align",
      values: ["left", "center", "right"],
      default: "center",
      description: "Only for small and medium.",
    },
  ],
  props: [
    {
      name: "attrs",
      type: "ImageBlockAttrs",
      description: "src, alt, caption, size, align, decorative.",
    },
    {
      name: "onChange",
      type: "(patch) => void",
      description: "Attribute changes.",
    },
    {
      name: "onPickFile / onRemove / onRetry",
      type: "() => void",
      description: "Replace, remove, retry a failed upload.",
    },
    {
      name: "progress",
      type: "number | null",
      description: "0 to 1 while uploading.",
    },
    {
      name: "error",
      type: "string | null",
      description: "Upload error, with Retry.",
    },
    {
      name: "upload (extension option)",
      type: "ImageUploadHandler",
      description:
        "(file, { onProgress, signal }) => Promise<string | { src, alt }>.",
    },
    { name: "labels", type: "Partial<EditorImageBlockLabels>", description: "Every string, for translation: upload, link field, size letters, align(a), replace, remove, alt text popover, caption, upload announcements. Also an option of ImageBlockExtension. Defaults in defaultEditorImageBlockLabels." },
  ],
  states: ["data-state", "data-size", "data-align", "data-missing"],
  tokens: [
    "foreground",
    "muted-foreground",
    "border",
    "popover",
    "warning",
    "warning-foreground",
    "destructive",
    "destructive-foreground",
    "ring",
    "radius-lg",
    "radius-2xl",
  ],
  motion: ["press", "hover", "layout"],
  accessibility: {
    keyboard: [
      {
        keys: "Arrow keys (in the text)",
        action: "Select the image as a node",
      },
      {
        keys: "Tab",
        action:
          "Moves through size, alignment, replace, remove, alt text and caption",
      },
      {
        keys: "Backspace / Delete (node selected)",
        action: "Removes the image",
      },
    ],
    notes: [
      'Missing alt text is a visible warning pill until fixed or the image is marked decorative (alt="").',
      "Upload progress is a progressbar with a value; success and failure are announced.",
    ],
  },
  registryDependencies: [
    "utils",
    "surface",
    "announce",
    "button",
    "checkbox",
    "input",
    "popover",
    "textarea",
    "rich-text-editor",
  ],
  dependencies: ["@tiptap/react", "@tiptap/pm", "lucide-react"],
  example:
    '<EditorImageBlock\n  attrs={{ src: "/harbour.jpg", alt: "", caption: "Morning in the harbour", size: "medium", align: "center", decorative: false }}\n  onChange={(patch) => update(patch)}\n/>',
});
