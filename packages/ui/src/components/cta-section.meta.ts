import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "CtaSection",
  slug: "cta-section",
  kind: "core",
  group: "Marketing",
  summary: "The closing ask of a page: one sentence and one primary action, plain, framed, highlight or inverted.",
  use: ["The end of a landing page", "Between long sections, once"],
  avoid: ["Several on one page", "Announcements: use AnnouncementBar"],
  parts: [
    { name: "CtaSection", slot: "cta-section", description: "Section and size container." },
    { name: "CtaSectionContent", slot: "cta-section-content", description: "Title and description." },
    { name: "CtaSectionTitle", slot: "cta-section-title", description: "The h2." },
    { name: "CtaSectionDescription", slot: "cta-section-description", description: "One sentence." },
    { name: "CtaSectionActions", slot: "cta-section-actions", description: "Buttons; stack on narrow widths." },
  ],
  variants: [
    { name: "variant", values: ["plain", "framed", "highlight", "inverted"], default: "framed" },
    { name: "align", values: ["center", "split"], default: "center" },
  ],
  props: [{ name: "contained", type: "boolean", default: "true", description: "Constrain to max-w-7xl." }],
  states: ["data-variant", "data-align"],
  tokens: ["card", "card-foreground", "border", "foreground", "background", "muted-foreground", "text-heading-1", "text-heading-2"],
  motion: [],
  accessibility: {
    role: "region (section) labelled by its heading when you add aria-labelledby",
    keyboard: [{ keys: "Tab", action: "Reaches the actions" }],
    notes: ["In the highlight variant the primary button inverts to ink so it still reads as the one action.", "inverted is an ink slab with data-theme=dark: every token inside takes its dark-theme value (background turns dark, ai and the other accents lighten), so components keep their contrast. An illustration that must keep its own colours there should not read theme tokens: resolve them at :root into custom properties of its own and use those.", "In the inverted variant use a secondary button for contrast, or keep the primary if it is the page's one ask."],
  },
  registryDependencies: ["utils"],
  dependencies: ["class-variance-authority"],
  example: `<CtaSection>\n  <CtaSectionContent>\n    <CtaSectionTitle>Put a person back in the loop</CtaSectionTitle>\n    <CtaSectionDescription>Free for small teams.</CtaSectionDescription>\n  </CtaSectionContent>\n  <CtaSectionActions><Button size="lg">Start building</Button></CtaSectionActions>\n</CtaSection>`,
});
