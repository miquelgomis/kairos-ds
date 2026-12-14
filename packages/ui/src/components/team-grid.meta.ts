import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "TeamGrid",
  slug: "team-grid",
  kind: "core",
  group: "Marketing",
  summary: "The people behind a product: portrait, name, role, a line of bio and profile links, in a grid that fits its width.",
  use: ["About and careers pages", "Speakers or authors"],
  avoid: ["User lists inside an app: use List or Table with Avatar"],
  parts: [
    { name: "TeamGrid", slot: "team-grid", description: "The list (inside a size container)." },
    { name: "TeamMember", slot: "team-member", description: "One person." },
    { name: "TeamMemberPhoto", slot: "team-member-photo", description: "4:5 portrait, initials when missing." },
    { name: "TeamMemberName", slot: "team-member-name", description: "The h3." },
    { name: "TeamMemberRole", slot: "team-member-role", description: "Role." },
    { name: "TeamMemberBio", slot: "team-member-bio", description: "One or two sentences." },
    { name: "TeamMemberLinks", slot: "team-member-links", description: "Icon links; each needs aria-label." },
  ],
  variants: [{ name: "columns", values: ["2", "3", "4"], default: "4" }],
  props: [
    { name: "TeamMemberPhoto.src", type: "string", description: "Portrait URL." },
    { name: "TeamMemberPhoto.name", type: "string", description: "For the initials fallback." },
  ],
  states: [],
  tokens: ["muted", "muted-foreground", "border", "foreground", "accent", "ring", "font-mono"],
  motion: ["hover", "press"],
  accessibility: {
    role: "list of people",
    keyboard: [{ keys: "Tab", action: "Reaches profile links" }],
    notes: ["Portraits are decorative (alt=\"\"): the name follows immediately.", "Icon links need names: \"Ana López on LinkedIn\"."],
  },
  registryDependencies: ["utils", "avatar"],
  dependencies: ["radix-ui"],
  example: `<TeamGrid>\n  <TeamMember>\n    <TeamMemberPhoto name="Ana López" src="/ana.jpg" />\n    <TeamMemberName>Ana López</TeamMemberName>\n    <TeamMemberRole>Design</TeamMemberRole>\n  </TeamMember>\n</TeamGrid>`,
});
