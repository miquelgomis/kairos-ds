import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Textarea",
  slug: "textarea",
  kind: "core",
  group: "Inputs",
  summary: "A multi-line text control that grows with its content.",
  use: ["Comments, descriptions, feedback"],
  avoid: ["Prompting an agent: use PromptInput, which handles submit, stop and attachments"],
  parts: [{ name: "Textarea", slot: "textarea", description: "The native textarea." }],
  variants: [],
  props: [],
  states: ["aria-invalid", "disabled", "readonly", ":focus-visible"],
  tokens: ["input", "ring", "foreground", "muted-foreground", "destructive", "radius-md"],
  motion: ["hover"],
  accessibility: { role: "textbox", keyboard: [], notes: ["Inside a Field it gets its id, aria-describedby and aria-invalid automatically."] },
  registryDependencies: ["utils", "field", "input"],
  dependencies: [],
  example: `<Textarea placeholder="What should change?" />`,
});
