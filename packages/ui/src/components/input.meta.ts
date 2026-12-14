import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Input",
  slug: "input",
  kind: "core",
  group: "Inputs",
  summary: "A single-line text control.",
  use: ["Short free text: names, URLs, numbers"],
  avoid: ["Multi-line text or prompts: use Textarea or PromptInput", "A choice among few options: use RadioGroup or Select"],
  parts: [
    { name: "Input", slot: "input", description: "The native input." },
    { name: "(wrapper)", slot: "input-wrapper", description: "Rendered only when startIcon or endIcon is set; positions the icons." },
    { name: "(icons)", slot: "input-icon", description: "Decorative adornments; data-position is start or end." },
  ],
  variants: [],
  props: [
    { name: "type", type: "string", default: "\"text\"", description: "Native input type." },
    { name: "startIcon", type: "React.ReactNode", description: "Decorative icon before the text, from any source; 16px, muted." },
    { name: "endIcon", type: "React.ReactNode", description: "Decorative icon after the text. For a clickable action (clear, reveal) use InputGroup." },
  ],
  states: ["aria-invalid", "disabled", "readonly", ":focus-visible"],
  tokens: ["input", "ring", "foreground", "muted-foreground", "destructive", "card", "shadow-xs", "radius-lg"],
  motion: ["hover", "release"],
  accessibility: { role: "textbox", keyboard: [], notes: ["Inside a Field it gets its id, aria-describedby and aria-invalid automatically.", "Set autoComplete for personal data.", "Adornment icons are aria-hidden and ignore the pointer, so clicks reach the input."] },
  registryDependencies: ["utils", "field", "icon"],
  dependencies: [],
  example: `import { Search } from "lucide-react";\n\n<Input type="search" startIcon={<Search />} placeholder="Orders, customers…" aria-label="Search" />`,
});
