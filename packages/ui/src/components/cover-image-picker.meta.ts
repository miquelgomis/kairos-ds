import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Cover image picker",
  slug: "cover-image-picker",
  kind: "core",
  group: "Editor",
  summary:
    "A post's cover image: upload, drop or pick from a library, set the focal point so every crop keeps the subject, write alt text, caption and credit, replace or remove.",
  use: [
    "Feature images of posts, pages and newsletters",
    "Any hero image that is cropped differently in cards, lists and social previews",
  ],
  avoid: [
    "Several images: use ImageUpload",
    "Images in the body: the editor's image block",
  ],
  parts: [
    {
      name: "CoverImagePicker",
      slot: "cover-image-picker",
      description: "data-state empty|uploading|ready|focal.",
    },
    {
      name: "(dropzone)",
      slot: "cover-image-picker-dropzone",
      description: "Empty state with drop, upload and library.",
    },
    {
      name: "(frame)",
      slot: "cover-image-picker-frame",
      description: "Preview at the chosen ratio, cropped at the focal point.",
    },
    {
      name: "(focal)",
      slot: "cover-image-picker-focal",
      description: "Draggable focal marker, moved with arrow keys.",
    },
    {
      name: "(crops)",
      slot: "cover-image-picker-crops",
      description: "Square, portrait and card crops.",
    },
  ],
  variants: [],
  props: [
    {
      name: "value / defaultValue / onValueChange",
      type: "CoverImageValue | null",
      description: "{ src, alt, focalX, focalY, caption?, credit? }.",
    },
    {
      name: "onUpload",
      type: "(file, { onProgress }) => Promise<string>",
      description: "Without it, the file is shown from an object URL.",
    },
    {
      name: "onBrowse",
      type: "() => void",
      description: "Your media library or stock photo search.",
    },
    {
      name: "ratio",
      type: "number",
      default: "16 / 9",
      description: "Main preview ratio.",
    },
    {
      name: "cropPreviews / showCaption",
      type: "boolean",
      default: "true",
      description: "Extra previews and fields.",
    },
    { name: "labels", type: "Partial<CoverImagePickerLabels>", description: "Every string, for translation: drop prompt, buttons, focalPoint(x, y) with percentages in the locale, crop names, field labels and placeholders, announcements. browseLabel still wins. Defaults in defaultCoverImagePickerLabels." },
  ],
  states: ["data-state", "data-drag-over"],
  tokens: [
    "border",
    "foreground",
    "muted-foreground",
    "ink",
    "ink-foreground",
    "warning",
    "warning-foreground",
    "destructive",
    "radius-lg",
    "radius-2xl",
  ],
  motion: ["layout", "hover", "press"],
  accessibility: {
    keyboard: [
      {
        keys: "Arrow keys (focal marker)",
        action: "Move 2%; with Shift, 10%",
      },
      {
        keys: "Enter / Escape (focal marker)",
        action: "Finish setting the focal point",
      },
    ],
    notes: [
      'The focal marker\'s name reads its position ("50% across, 40% down").',
      "Missing alt text shows a warning pill on the image.",
    ],
  },
  registryDependencies: ["utils", "announce", "button", "input", "field"],
  dependencies: ["lucide-react"],
  example:
    "<CoverImagePicker value={cover} onValueChange={setCover} onUpload={(file, { onProgress }) => upload(file, onProgress)} />",
});
