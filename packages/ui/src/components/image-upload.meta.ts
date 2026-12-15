import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ImageUpload",
  slug: "image-upload",
  kind: "core",
  group: "Inputs",
  summary: "Add images by drop, pick or paste, preview them at once, reorder them (the first is the cover), set the cover, remove, and write alt text for each.",
  use: ["Product photos in a store admin, listing photos, post images"],
  avoid: ["One profile picture: use AvatarUpload", "Non-image files: use Dropzone with FileList"],
  parts: [
    { name: "ImageUpload", slot: "image-upload", description: "The manager; the whole area takes dropped images." },
    { name: "(tile)", slot: "image-upload-item", description: "A sortable tile with preview, actions and progress." },
    { name: "(cover)", slot: "image-upload-cover", description: "Badge on the first image." },
    { name: "(alt)", slot: "image-upload-alt", description: "Alt text field under each tile." },
    { name: "(add)", slot: "image-upload-add", description: "Add tile; opens the picker." },
    { name: "(summary)", slot: "image-upload-summary", description: "Count, limits and missing alt text." },
  ],
  variants: [],
  props: [
    { name: "value / onChange", type: "{ id, file?, src?, alt, status?, progress?, error? }[]", description: "Images in order; the first is the cover." },
    { name: "accept", type: "string", default: '"image/*"', description: "Accepted types." },
    { name: "maxSize / maxFiles", type: "number", default: "— / 12", description: "Limits." },
    { name: "altText", type: "boolean", default: "true", description: "Alt text field per image." },
    { name: "ratio / minItemWidth", type: "number / string", default: '1 / "8.5rem"', description: "Tile shape and size." },
    { name: "coverLabel", type: "string", default: '"Cover"', description: "Name of the first image's role." },
    { name: "createId", type: "() => string", description: "Ids for new images." },
    { name: "labels", type: "Partial<ImageUploadLabels>", description: "Every string, for translation: cover, add tile, summary line, tile actions, reorder handle, alt field, announcements, and dropzone (DropzoneLabels for refused files). Numbers come formatted in the locale. coverLabel still wins. Defaults in defaultImageUploadLabels." },
  ],
  states: ["data-state=idle|accept|partial|reject|disabled", "data-cover", "data-status on tiles"],
  tokens: ["raised", "border", "foreground", "background", "popover", "destructive", "input", "warning", "ring"],
  motion: ["layout", "release", "hover"],
  accessibility: {
    role: "list",
    keyboard: [
      { keys: "Space / Enter on a tile", action: "Lift it; arrows move it, Space drops, Escape cancels" },
      { keys: "Tab", action: "Tile, its actions (make cover, remove), its alt text field" },
      { keys: "Ctrl/Cmd + V", action: "Paste images" },
    ],
    notes: [
      "Previews use object URLs, revoked when an image is removed and on unmount (useObjectUrls).",
      "Moving an image first, or making it the cover, announces the new cover.",
      "Each alt field is labelled \"Alt text for image n\"; the summary counts images without alt text.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce", "format", "locale-provider", "dropzone", "sortable-grid"],
  dependencies: [],
  example: `<ImageUpload value={photos} onChange={setPhotos} maxFiles={8} maxSize={8_000_000} />`,
});
