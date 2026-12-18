import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Card",
  slug: "card",
  kind: "core",
  group: "Layout",
  summary: "A bounded surface that groups one subject: a run, a product, an article, a plan. Outline, elevated, filled or ghost; vertical or horizontal; with media, overlays and whole-card links.",
  use: [
    "A self-contained object: a run, a file, a summary",
    "Product tiles, article teasers and plan cards with an image (CardMedia)",
    "A whole-card link to a detail page (interactive + asChild with an <a>)",
    "Hero tiles with text over an image (CardMedia fill)",
  ],
  avoid: [
    "Wrapping every section of a page: whitespace and headings are usually enough",
    "Grids of identical cards as a substitute for structure (bento)",
    "Nesting interactive controls inside an interactive card: make only the title a link instead",
  ],
  parts: [
    { name: "Card", slot: "card", description: "The surface. Exposes data-variant, data-size, data-orientation, data-interactive." },
    { name: "CardMedia", slot: "card-media", description: "Image, video or illustration at a fixed ratio; bleeds to the edges, insets, or fills the card behind the content." },
    { name: "CardHeader", slot: "card-header", description: "Eyebrow, title, description and optional action." },
    { name: "CardEyebrow", slot: "card-eyebrow", description: "Small sentence-case tag above the title: category, status, date." },
    { name: "CardTitle", slot: "card-title", description: "The subject. Scales with size." },
    { name: "CardDescription", slot: "card-description", description: "Supporting line." },
    { name: "CardAction", slot: "card-action", description: "Top-right control." },
    { name: "CardContent", slot: "card-content", description: "Body." },
    { name: "CardFooter", slot: "card-footer", description: "Actions, price, metadata." },
  ],
  variants: [
    { name: "variant", values: ["outline", "elevated", "filled", "ghost"], default: "outline", description: "How the surface separates from the page." },
    { name: "size", values: ["sm", "md", "lg"], default: "md", description: "Padding and gap (--card-pad, --card-gap); title scales with it." },
    { name: "orientation", values: ["vertical", "horizontal"], default: "vertical", description: "Horizontal puts CardMedia on the start side from the sm breakpoint (--card-media-size, default 40%)." },
    { name: "interactive", values: ["false", "true"], default: "false", description: "Lifts with a printed shadow on hover, presses flat, and shows the focus ring." },
  ],
  props: [
    { name: "asChild", type: "boolean", default: "false", description: "Render the child element (e.g. <a>) as the card." },
    { name: "CardMedia.ratio", type: "number", default: "16 / 9", description: "Width over height of the media box. A non-positive or non-finite ratio falls back to 16 / 9." },
    { name: "CardMedia.fill", type: "boolean", default: "false", description: "Cover the whole card behind the content (overlay layout)." },
    { name: "CardMedia.scrim", type: "boolean", default: "true", description: "With fill: a tonal scrim so overlaid text keeps its contrast." },
    { name: "CardMedia.inset", type: "boolean", default: "false", description: "Keep the card padding around the media instead of bleeding." },
  ],
  states: ["data-variant", "data-size", "data-orientation", "data-interactive", ":hover", ":focus-visible", ":active"],
  tokens: ["card", "card-foreground", "border", "input", "muted", "foreground", "muted-foreground", "background", "ring", "radius-2xl", "shadow-sm", "shadow-md", "font-display"],
  motion: ["hover", "release", "reveal", "layout"],
  accessibility: {
    keyboard: [
      { keys: "Tab", action: "Focuses the card when it is rendered as a link (interactive + asChild) or is interactive with onClick" },
      { keys: "Enter / Space", action: "Activates an interactive card with onClick (it is a role=button div)" },
    ],
    notes: [
      "interactive with onClick and no asChild makes the card a button (role=button, tabIndex 0, Enter and Space): prefer asChild with an <a> for navigation.",
      "CardTitle is a div: wrap its text in a heading of the right level for the page outline.",
      "A whole-card link reads its full text as the link name: keep cards short, or link only the title.",
      "Images in CardMedia need alt text, or alt=\"\" when the title already says it.",
      "With CardMedia fill, the scrim keeps overlaid text at AA; check contrast if you turn it off.",
    ],
  },
  registryDependencies: ["utils", "slot", "icon"],
  dependencies: ["class-variance-authority"],
  example: `<Card variant="elevated" interactive asChild>
  <a href="/products/field-notebook">
    <CardMedia ratio={4 / 3}><img src="/notebook.jpg" alt="" /></CardMedia>
    <CardHeader>
      <CardEyebrow>Stationery</CardEyebrow>
      <CardTitle><h3>Field notebook</h3></CardTitle>
      <CardDescription>Dot grid, 96 pages</CardDescription>
    </CardHeader>
    <CardFooter className="font-mono text-code">€18.00</CardFooter>
  </a>
</Card>`,
});
