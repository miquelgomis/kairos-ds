import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "FileInput",
  slug: "file-input",
  kind: "core",
  group: "Inputs",
  summary: "A file control the size of a text input: a Choose file button and the chosen names; files can be dragged onto it or pasted.",
  use: ["A file field in a form row: resume, invoice, CSV import"],
  avoid: ["Many files or the main upload of a page: use Dropzone", "Images that need preview: use ImageUpload or AvatarUpload"],
  parts: [
    { name: "FileInput", slot: "file-input", description: "The input-shaped frame and drop target." },
    { name: "(button)", slot: "file-input-button", description: "Opens the picker; takes the Field label." },
    { name: "(value)", slot: "file-input-value", description: "Chosen names and total size." },
    { name: "(clear)", slot: "file-input-clear", description: "Removes the choice." },
  ],
  variants: [{ name: "size", values: ["sm", "md", "lg"], default: "md" }],
  props: [
    { name: "buttonIcon", type: "ReactNode", description: "Icon before the button label, from any source. Decorative." },
    { name: "value / defaultValue / onFilesChange", type: "File[]", description: "Controlled or not." },
    { name: "accept, multiple, maxSize, maxFiles", type: "as Dropzone", description: "Checks." },
    { name: "onFilesRejected", type: "(rejections) => void", description: "Refused files with reasons." },
    { name: "name", type: "string", description: "Native input name; dropped and pasted files are written into it so plain form posts carry them." },
    { name: "placeholder / buttonLabel", type: "string", description: "Texts." },
    { name: "labels", type: "Partial<FileInputLabels>", description: "Every string, for translation: placeholder, button, count(nText, n), drag states, required/invalid, remove, announcements, and fileCheck (FileCheckMessages). placeholder and buttonLabel still win. Defaults in defaultFileInputLabels." },
  ],
  states: ["data-state=idle|accept|partial|reject|disabled", "data-empty", "data-invalid (button)"],
  tokens: ["input", "secondary", "raised", "muted-foreground", "warning", "destructive", "ring"],
  motion: ["hover", "press"],
  accessibility: {
    role: "button",
    keyboard: [
      { keys: "Enter / Space", action: "Open the picker" },
      { keys: "Ctrl/Cmd + V", action: "Paste files" },
    ],
    notes: ["The chosen names are the button's description.", "Clearing returns focus to the button and is announced."],
  },
  registryDependencies: ["utils", "icons", "announce", "format", "field", "input", "locale-provider", "dropzone"],
  dependencies: [],
  example: `<Field>\n  <FieldLabel>Invoice</FieldLabel>\n  <FileInput accept=".pdf" maxSize={10_000_000} name="invoice" />\n</Field>`,
});
