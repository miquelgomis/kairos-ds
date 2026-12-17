import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "AvatarUpload",
  slug: "avatar-upload",
  kind: "core",
  group: "Inputs",
  summary: "A profile picture control: pick, drop or paste an image, frame it with pan and zoom (pointer or keyboard), and get a cropped Blob from a canvas.",
  use: ["Profile and account settings, team and workspace logos"],
  avoid: ["Several images: use ImageUpload", "Showing an avatar: use Avatar"],
  parts: [
    { name: "AvatarUpload", slot: "avatar-upload", description: "Preview, Replace and Remove; a drop target." },
    { name: "(preview)", slot: "avatar-upload-preview", description: "Round or square picture." },
    { name: "(editor)", slot: "avatar-upload-editor", description: "Crop area, zoom slider, Cancel and Apply." },
    { name: "(crop)", slot: "avatar-upload-crop", description: "The framing surface: drag or arrow keys to pan." },
  ],
  variants: [{ name: "shape", values: ["circle", "square"], default: "circle" }],
  props: [
    { name: "src", type: "string", description: "Current picture URL." },
    { name: "onChange", type: "(blob: Blob | null) => void", description: "Cropped image, or null when removed." },
    { name: "fallback", type: "ReactNode", description: "Initials or an icon when empty." },
    { name: "size", type: "number", default: "72", description: "Preview size in px." },
    { name: "outputSize / outputType", type: "number / string", default: '512 / "image/png"', description: "Output square side and format." },
    { name: "accept / maxSize", type: "string / number", description: "Checks." },
    { name: "labels", type: "Partial<AvatarUploadLabels>", description: "Every string, for translation: buttons, drop hints, cropper names and hint, zoom, announcements, none(label), and fileCheck (FileCheckMessages). Zoom value is a percentage in the locale. label still wins. Defaults in defaultAvatarUploadLabels." },
  ],
  states: ["data-state=empty|filled|editing|accept|partial|reject"],
  tokens: ["raised", "border", "muted-foreground", "foreground", "destructive", "background", "ring"],
  motion: ["press", "hover"],
  accessibility: {
    role: "group",
    keyboard: [
      { keys: "Arrow keys", action: "Move the image in the frame (Shift: larger steps)" },
      { keys: "+ / −", action: "Zoom in or out (also the slider)" },
      { keys: "Enter", action: "Apply" },
      { keys: "Escape", action: "Cancel" },
    ],
    notes: [
      "The crop area takes focus when the editor opens; focus returns to Replace after Apply or Cancel.",
      "The frame always stays covered by the image; zoom keeps the centre.",
      "cropImage() is exported for custom croppers.",
      "A file that passes the type and size checks but does not decode closes the editor with an alert (labels.unreadable) and reaches onFilesRejected with reason \"type\".",
    ],
  },
  registryDependencies: ["utils", "icons", "announce", "button", "slider", "locale-provider", "dropzone", "object-url"],
  dependencies: [],
  example: `<AvatarUpload src={user.avatar} fallback="MG" onChange={(blob) => blob ? save(blob) : clear()} />`,
});
