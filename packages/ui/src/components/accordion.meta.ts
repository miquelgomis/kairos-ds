import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Accordion",
  slug: "accordion",
  kind: "core",
  group: "Layout",
  summary: "A stack of headed sections where each body opens and closes in place.",
  use: ["FAQs, settings groups, long references people scan by heading", "Progressive disclosure where only one or a few sections matter at a time"],
  avoid: ["One disclosure on its own: use Collapsible", "Content everyone must read: show it", "Switching between peer views: use Tabs"],
  parts: [
    { name: "Accordion", slot: "accordion", description: "Root. type=\"single\" or \"multiple\"." },
    { name: "AccordionItem", slot: "accordion-item", description: "One section, separated from the next by a row divider." },
    { name: "AccordionTrigger", slot: "accordion-trigger", description: "Heading button inside an h3 (accordion-header)." },
    { name: "AccordionContent", slot: "accordion-content", description: "The section body (role=region), height-animated." },
  ],
  variants: [],
  props: [
    { name: "type", type: '"single" | "multiple"', description: "One open section at a time, or many." },
    { name: "collapsible", type: "boolean", default: "false", description: "With type=single: allow closing the open section." },
    { name: "value / defaultValue", type: "string | string[]", description: "Open section(s)." },
    { name: "onValueChange", type: "(value) => void", description: "Open sections handler." },
    { name: "icon", type: "ReactNode | null", description: "On AccordionTrigger: replace or hide the chevron." },
    { name: "startIcon", type: "ReactNode", description: "On AccordionTrigger: a decorative leading icon from any source (svg, icon font in a data-icon span, img), sized to 16px." },
  ],
  states: ["data-state=open|closed", "data-disabled", "data-orientation"],
  tokens: ["border", "foreground", "muted-foreground", "ring", "text-label", "text-body-sm"],
  motion: ["release", "layout", "exit-overlay", "hover"],
  accessibility: {
    role: "region",
    keyboard: [
      { keys: "Enter / Space", action: "Opens or closes the focused section" },
      { keys: "ArrowDown / ArrowUp", action: "Moves focus to the next or previous heading" },
      { keys: "Home / End", action: "Moves focus to the first or last heading" },
    ],
    notes: ["Each trigger sits inside an h3, so sections appear in the heading outline.", "Content is labelled by its trigger."],
  },
  registryDependencies: ["utils", "icons", "collapsible"],
  dependencies: ["radix-ui"],
  example: `<Accordion type="single" collapsible defaultValue="data">\n  <AccordionItem value="data">\n    <AccordionTrigger>Is my data used for training?</AccordionTrigger>\n    <AccordionContent>No. Workspace content is never used to train models.</AccordionContent>\n  </AccordionItem>\n  <AccordionItem value="limits">\n    <AccordionTrigger>What happens when I hit the usage limit?</AccordionTrigger>\n    <AccordionContent>Runs pause and resume at the next billing cycle.</AccordionContent>\n  </AccordionItem>\n</Accordion>`,
});
