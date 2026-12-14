import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Input",
  slug: "input",
  kind: "core",
  group: "Inputs",
  summary: "A single-line text control.",
  use: ["Short free text: names, URLs, numbers"],
  avoid: ["Multi-line text or prompts: use Textarea or PromptInput", "A choice among few options: use RadioGroup or Select"],
  parts: [{ name: "Input", slot: "input", description: "The native input." }],
  variants: [],
  props: [{ name: "type", type: "string", default: "\"text\"", description: "Native input type." }],
  states: ["aria-invalid", "disabled", "readonly", ":focus-visible"],
  tokens: ["input", "ring", "foreground", "muted-foreground", "destructive", "radius-md"],
  motion: ["hover"],
  accessibility: { role: "textbox", keyboard: [], notes: ["Inside a Field it gets its id, aria-describedby and aria-invalid automatically.", "Set autoComplete for personal data."] },
  registryDependencies: ["utils", "field"],
  dependencies: [],
  example: `<Input type="url" placeholder="https://" />`,
});
