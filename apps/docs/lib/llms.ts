import type { ComponentMeta } from "@kairos-ds/ui";
import { componentFamilies, componentsIn, SITE } from "./docs";
import { componentMarkdown } from "./markdown";

/**
 * The component reference split by sidebar group, one text file each (/llms/inputs.txt), so an
 * agent can load the area it works in instead of the whole reference in /llms-full.txt.
 */
export interface LlmsArea {
  slug: string;
  title: string;
  family: string;
  components: ComponentMeta[];
}

export const llmsAreaSlug = (group: string) => group.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const llmsAreas: LlmsArea[] = [
  ...componentFamilies.flatMap((family) => family.groups.map((group) => ({ group, family: family.title }))),
  { group: "Other", family: "Core components" },
  { group: "Other agent", family: "Agent components" },
]
  .map(({ group, family }) => ({ slug: llmsAreaSlug(group), title: group, family, components: componentsIn(group) }))
  .filter((area) => area.components.length > 0);

export const llmsAreaHref = (area: Pick<LlmsArea, "slug">) => `/llms/${area.slug}.txt`;

/** One component's Markdown, demoted one level so it nests under a file heading. */
const nested = (c: ComponentMeta) => componentMarkdown(c).replace(/^# /, "## ").replace(/\n## /g, "\n### ");

export function llmsAreaText(area: LlmsArea): string {
  return [
    `# Kairos: ${area.title} (${area.family.toLowerCase()})`,
    `> ${area.components.length} components. Rules for generated UI and the other areas: ${SITE}/llms.txt`,
    ...area.components.map(nested),
  ].join("\n\n");
}

export function llmsFullText(components: readonly ComponentMeta[]): string {
  return ["# Kairos: full component reference", `> Too big for your context? Load one area at a time: ${SITE}/llms.txt lists them.`, ...components.map(nested)].join("\n\n");
}
