import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Hero",
  slug: "hero",
  kind: "core",
  group: "Marketing",
  summary: "The opening statement of a page: eyebrow, title, description and one primary action, centred, split with media, or over background media.",
  use: ["The top of a landing or product page", "Announcing what a product does in one sentence"],
  avoid: [
    "Gradient-filled headline words, background grids, glows: the type and the media carry it",
    "More than one primary action",
    "Section headings further down the page: use FeatureSection or CtaSection",
  ],
  parts: [
    { name: "Hero", slot: "hero", description: "Section and size container." },
    { name: "HeroContent", slot: "hero-content", description: "Copy column." },
    { name: "HeroEyebrow", slot: "hero-eyebrow", description: "Overline above the title; a link with asChild." },
    { name: "HeroTitle", slot: "hero-title", description: "The h1. Display face at large sizes; wrap a word in <mark> for a pink block." },
    { name: "HeroDescription", slot: "hero-description", description: "One or two sentences." },
    { name: "HeroActions", slot: "hero-actions", description: "Buttons; stack full width on narrow widths." },
    { name: "HeroNote", slot: "hero-note", description: "Reassurance under the actions." },
    { name: "HeroMedia", slot: "hero-media", description: "Image or video: framed, beside the copy, or behind it under a solid scrim." },
  ],
  variants: [
    { name: "variant", values: ["centered", "split", "media"], default: "centered" },
    { name: "size", values: ["sm", "md", "lg"], default: "md", description: "Vertical padding." },
    { name: "tone", values: ["plain", "highlight", "ink"], default: "plain", description: "highlight is a pink panel (the primary button inverts to ink); ink is a dark slab that carries data-theme=dark." },
    { name: "HeroTitle.voice", values: ["grotesk", "serif"], default: "grotesk", description: "serif is kept for compatibility and renders as display semibold." },
  ],
  props: [
    { "name": "HeroTitle.as", "type": "\"h1\" | \"h2\" | \"h3\" | \"h4\" | \"h5\" | \"h6\"", "default": "\"h1\"", "description": "Heading element. Default \"h1\"; \"h2\" for a hero further down a page." },
    { name: "contained", type: "boolean", default: "true", description: "Constrain content to max-w-7xl." },
    { name: "HeroMedia.scrim", type: "50 | 70 | 85", default: "70", description: "Scrim opacity over background media, for legible text." },
  ],
  states: ["data-variant", "data-tone", "data-voice"],
  tokens: ["background", "foreground", "muted-foreground", "border", "muted", "highlight", "highlight-foreground", "ink", "ink-foreground", "font-display", "text-display", "text-heading-1", "text-body-lg"],
  motion: [],
  accessibility: {
    role: "region (section); the title is the page's h1",
    keyboard: [{ keys: "Tab", action: "Reaches the eyebrow link (if any) and the actions" }],
    notes: [
      "Background media is decorative: alt=\"\" on images; videos muted, with controls or paused under reduced motion.",
      "The scrim is a solid tint, so contrast holds over any image.",
      "Only one h1 per page: use the Hero's title as it.",
    ],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: ["class-variance-authority"],
  example: `<Hero variant="split">\n  <HeroContent>\n    <HeroEyebrow asChild><a href="/changelog">Version 2 is out</a></HeroEyebrow>\n    <HeroTitle>Interfaces for the moment that matters</HeroTitle>\n    <HeroDescription>Components for products where an agent does the work and a person makes the call.</HeroDescription>\n    <HeroActions>\n      <Button size="lg">Start building</Button>\n      <Button size="lg" variant="outline">Read the docs</Button>\n    </HeroActions>\n  </HeroContent>\n  <HeroMedia><img src="/screenshot.png" alt="The approval card in a running agent" /></HeroMedia>\n</Hero>`,
});
