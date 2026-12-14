import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Field",
  slug: "field",
  kind: "core",
  group: "Forms",
  summary: "Label, control, description and error, with their ids wired for assistive tech.",
  use: ["Every form control that has a visible label"],
  avoid: ["Placeholder text as the only label"],
  parts: [
    { name: "Field", slot: "field", description: "Wrapper and id provider." },
    { name: "FieldLabel", slot: "field-label", description: "Label bound to the control." },
    { name: "FieldDescription", slot: "field-description", description: "Help text, referenced by aria-describedby." },
    { name: "FieldError", slot: "field-error", description: "Error text, shown when invalid, referenced by aria-describedby." },
    { name: "Label", slot: "label", description: "Standalone label." },
  ],
  variants: [],
  props: [{ name: "invalid", type: "boolean", default: "false", description: "Sets aria-invalid on the control and shows FieldError." }],
  states: ["data-invalid"],
  tokens: ["muted-foreground", "destructive"],
  motion: ["enter-content"],
  accessibility: {
    keyboard: [],
    notes: [
      "Input, Textarea, Select, Checkbox and Switch read the Field context: no manual ids.",
      "Errors say what to do next, not only what went wrong.",
    ],
  },
  registryDependencies: ["utils", "icon"],
  dependencies: ["radix-ui"],
  example: `<Field invalid={!!error}>\n  <FieldLabel>Repository</FieldLabel>\n  <Input placeholder="owner/name" />\n  <FieldDescription>The agent gets read access only.</FieldDescription>\n  <FieldError>{error}</FieldError>\n</Field>`,
});
