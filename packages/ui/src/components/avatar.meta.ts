import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Avatar",
  slug: "avatar",
  kind: "core",
  group: "Data display",
  summary: "A picture of a person or an agent, with initials as the fallback; people sit on a raised disc, agents on a solid ai-green disc.",
  use: ["Showing who wrote, approved or ran something", "Mixed rosters of people and agents (AvatarGroup)"],
  avoid: ["Decorative faces for an AI: agents get the ai-green disc, never a human photo", "Status alone: pair with text"],
  parts: [
    { name: "Avatar", slot: "avatar", description: "Root. kind=\"agent\" switches shape and tone." },
    { name: "AvatarImage", slot: "avatar-image", description: "The image; hidden until it loads." },
    { name: "AvatarFallback", slot: "avatar-fallback", description: "Initials (see initialsOf) shown until or instead of the image." },
    { name: "AvatarGroup", slot: "avatar-group", description: "Overlapping avatars; max collapses the rest into a count." },
    { name: "AvatarGroupCount", slot: "avatar-group-count", description: "\"+N\", read as \"N more\"." },
  ],
  variants: [
    { name: "kind", values: ["human", "agent"], default: "human", description: "Raised neutral disc for people; solid ai-green disc for agents." },
    { name: "size", values: ["sm", "md", "lg", "xl"], default: "md", description: "xl is 56px with display-face initials. An icon inside the fallback is sized to the avatar." },
  ],
  props: [
    { name: "max", type: "number", description: "AvatarGroup: how many to show before the count." },
    { name: "label", type: "string", description: "AvatarGroup: accessible name, e.g. \"Reviewers\"." },
  ],
  states: ["data-kind", "data-size"],
  tokens: ["raised", "foreground", "ai", "ai-foreground", "background"],
  motion: [],
  accessibility: {
    role: "img (when named)",
    keyboard: [],
    notes: [
      "Give AvatarImage an alt with the name; when only initials show, put the name on the fallback with aria-label or next to the avatar as text.",
      "Shape, not colour alone, separates agents from people.",
    ],
  },
  registryDependencies: ["utils"],
  dependencies: ["radix-ui", "class-variance-authority"],
  example: `<AvatarGroup label="On this run" max={3}>\n  <Avatar><AvatarImage src="/ana.jpg" alt="Ana Ruiz" /><AvatarFallback>AR</AvatarFallback></Avatar>\n  <Avatar kind="agent"><AvatarFallback aria-label="Review agent">RV</AvatarFallback></Avatar>\n</AvatarGroup>`,
});
