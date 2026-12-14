import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Faq",
  slug: "faq",
  kind: "core",
  group: "Marketing",
  summary: "Frequently asked questions as an accordion, deep-linkable by URL fragment, with optional FAQPage structured data.",
  use: ["Pricing and product pages", "Help centres", "Anywhere search engines and agents should read questions and answers"],
  avoid: ["Hiding essential information behind a disclosure", "Long documentation: write a page"],
  parts: [
    { name: "Faq", slot: "faq", description: "Section; renders items and JSON-LD when given." },
    { name: "FaqHeader / FaqTitle / FaqDescription", slot: "faq-header", description: "Heading block; beside the list in the split layout." },
    { name: "FaqList", slot: "faq-list", description: "The accordion (several open at once)." },
    { name: "FaqItem", slot: "faq-item", description: "One question and answer; its id is the URL fragment." },
    { name: "FaqStructuredData", slot: "faq-structured-data", description: "FAQPage JSON-LD script." },
  ],
  variants: [{ name: "layout", values: ["stacked", "split"], default: "stacked" }],
  props: [
    { name: "items", type: "{ question: string; answer: ReactNode; answerText?: string; id?: string }[]", description: "Data-driven entries." },
    { name: "structuredData", type: "boolean", default: "false", description: "Emit FAQPage JSON-LD from items (answers as text)." },
    { name: "FaqItem.id", type: "string", description: "Fragment id; defaults to a slug of the question." },
    { name: "faqJsonLd(entries)", type: "function", description: "Builds the schema.org object yourself." },
  ],
  states: ["data-state=open|closed", "data-layout"],
  tokens: ["foreground", "muted-foreground", "border", "ring", "text-heading-2", "text-body"],
  motion: ["layout", "hover"],
  accessibility: {
    role: "region containing an accordion of buttons controlling regions",
    keyboard: [
      { keys: "Enter / Space", action: "Opens or closes the focused question" },
      { keys: "ArrowDown / ArrowUp", action: "Moves between questions" },
      { keys: "Home / End", action: "First / last question" },
    ],
    notes: [
      "Visiting #question-id opens that answer, so support can link to it.",
      "JSON-LD escapes \"<\" so answer text cannot break out of the script.",
    ],
  },
  registryDependencies: ["utils", "accordion"],
  dependencies: ["radix-ui"],
  example: `<Faq structuredData items={[\n  { question: "Can I cancel any time?", answer: "Yes. Your plan runs to the end of the period." },\n]}>\n  <FaqHeader><FaqTitle>Questions</FaqTitle></FaqHeader>\n</Faq>`,
});
