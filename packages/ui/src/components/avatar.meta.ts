import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Avatar",
  slug: "avatar",
  kind: "core",
  group: "Data display",
  summary: "A picture of a person, an agent or a brand, with initials as the fallback; people sit on a raised disc, agents on a solid ai-green disc, brands in a framed tile with a seeded monogram.",
  use: ["Showing who wrote, approved or ran something", "Mixed rosters of people and agents (AvatarGroup)", "Logos of companies, products, venues or agencies in a directory (kind=\"brand\"): real logos and monograms share one frame"],
  avoid: ["Decorative faces for an AI: agents get the ai-green disc, never a human photo", "Status alone: pair with text"],
  parts: [
    { name: "Avatar", slot: "avatar", description: "Root. kind=\"agent\" switches shape and tone." },
    { name: "AvatarImage", slot: "avatar-image", description: "The image; hidden until it loads." },
    { name: "AvatarFallback", slot: "avatar-fallback", description: "Initials (see initialsOf) shown until or instead of the image." },
    { name: "AvatarGroup", slot: "avatar-group", description: "Overlapping avatars; max collapses the rest into a count." },
    { name: "AvatarGroupCount", slot: "avatar-group-count", description: "\"+N\", read as \"N more\"." },
  ],
  variants: [
    { name: "kind", values: ["human", "agent", "brand"], default: "human", description: "Raised neutral disc for people; solid ai-green disc for agents; a framed card tile for brands, whose images are contained and padded." },
    { name: "shape", values: ["circle", "rounded", "square"], default: "circle", description: "Default circle for human and agent, rounded for brand. Rounded radius follows the size." },
    { name: "size", values: ["xs", "sm", "md", "lg", "xl", "2xl"], default: "md", description: "20, 24, 32, 40, 56 and 64px. xl and 2xl use display-face initials. Fixed boxes: no layout shift while an image loads." },
  ],
  props: [
    { name: "max", type: "number", description: "AvatarGroup: how many to show before the count." },
    { name: "label", type: "string", description: "AvatarGroup: accessible name, e.g. \"Reviewers\"." },
    { name: "AvatarFallback.seed", type: "string", description: "Picks a neutral monogram tone (ink, inverse, raised, secondary) from a stable hash of the seed. Use the slug, not the display name." },
    { name: "AvatarFallback.muted", type: "boolean", default: "false", description: "Grey fallback for a brand you may name but must not show." },
    { name: "monogramOf(name, letters?)", type: "(string, 1 | 2) => string", description: "One or two letters for a brand name, punctuation ignored." },
    { name: "hashSeed / monogramTone", type: "(seed: string) => number / string", description: "The hash and tone class behind seed." },
    { name: "labels", type: "AvatarGroup: Partial<AvatarGroupLabels>", description: "On AvatarGroup (passed to AvatarGroupCount), every string, for translation: the +N count's name. Defaults in defaultAvatarGroupLabels." },
  ],
  states: ["data-kind", "data-size", "data-shape", "data-muted (fallback)"],
  tokens: ["raised", "foreground", "ai", "ai-foreground", "background", "card", "border", "ink", "ink-foreground", "secondary", "secondary-foreground", "muted", "muted-foreground"],
  motion: [],
  accessibility: {
    role: "img (when named)",
    keyboard: [],
    notes: [
      "Give AvatarImage an alt with the name; when only initials show, put the name on the fallback with aria-label or next to the avatar as text.",
      "Shape, not colour alone, separates agents from people.",
      "A brand logo next to its printed name is decorative: alt=\"\" on AvatarImage and aria-hidden on the fallback, so the name is not read twice.",
    ],
  },
  registryDependencies: ["utils"],
  dependencies: ["radix-ui", "class-variance-authority"],
  example: `<AvatarGroup label="On this run" max={3}>\n  <Avatar><AvatarImage src="/ana.jpg" alt="Ana Ruiz" /><AvatarFallback>AR</AvatarFallback></Avatar>\n  <Avatar kind="agent"><AvatarFallback aria-label="Review agent">RV</AvatarFallback></Avatar>\n</AvatarGroup>\n\n<Avatar kind="brand" size="lg"><AvatarImage src="/logos/northwind.svg" alt="" /><AvatarFallback seed="northwind" aria-hidden>{monogramOf("Northwind")}</AvatarFallback></Avatar>`,
});
