import type { ComponentMeta } from "@kairos-ds/ui";
import manifestJson from "@kairos-ds/ui/manifest.json";
import { blockCategories, blockHref, blocksIn } from "./blocks";

export const SITE = "https://kairos.miquelgomis.es";
export const REPO = "https://github.com/miquelgomis/kairos-ds";

export const manifest = manifestJson as unknown as { name: string; version: string; components: ComponentMeta[] };

export const components = [...manifest.components].sort((a, b) => a.name.localeCompare(b.name));
export const agentComponents = components.filter((c) => c.kind === "agent");
export const coreComponents = components.filter((c) => c.kind === "core");

export function getComponent(slug: string): ComponentMeta | undefined {
  return components.find((c) => c.slug === slug);
}

export interface NavItem {
  title: string;
  href: string;
  /** Searchable one-liner. */
  summary: string;
}

export interface NavSection {
  title: string;
  /** Heading of the family this section belongs to (Core, Agent, Kits), shown once above its groups. */
  family?: string;
  /** Where the family heading links to (the Blocks index). */
  familyHref?: string;
  items: NavItem[];
}

type Group = NonNullable<ComponentMeta["group"]>;

/** Component families and the order of their groups in the sidebar, the home page and search. */
export const componentFamilies: { title: string; groups: Group[]; kind?: ComponentMeta["kind"] }[] = [
  {
    title: "Core components",
    groups: ["Actions", "Inputs", "Forms", "Editor", "Overlays", "Navigation", "Data display", "Feedback", "Media", "Layout", "Typography"],
  },
  { title: "Agent components", groups: ["Conversation", "Execution", "Trust & control"] },
  { title: "Kits", groups: ["Account", "Commerce", "Booking", "Directory", "Reviews", "Marketing", "Status", "Email", "Back office"] },
];

const knownGroups = new Set<string>(componentFamilies.flatMap((f) => f.groups));

/** A component's group, falling back to its kind for metas written before groups existed. */
export function groupOf(c: ComponentMeta): string {
  return c.group && knownGroups.has(c.group) ? c.group : c.kind === "agent" ? "Other agent" : "Other";
}

export function componentsIn(group: string): ComponentMeta[] {
  return components.filter((c) => groupOf(c) === group);
}

const toItem = (c: ComponentMeta): NavItem => ({ title: c.name, href: `/docs/components/${c.slug}`, summary: c.summary });

const componentSections: NavSection[] = [
  ...componentFamilies.flatMap((family) =>
    family.groups.map((group) => ({ title: group, family: family.title, items: componentsIn(group).map(toItem) })),
  ),
  { title: "Other", family: "Core components", items: componentsIn("Other").map(toItem) },
  { title: "Other agent", family: "Agent components", items: componentsIn("Other agent").map(toItem) },
].filter((s) => s.items.length > 0);

/** Full pages and emails built from components: one sidebar group per category, under a "Blocks" heading. */
export const BLOCKS_FAMILY = "Blocks";
const blockSections: NavSection[] = blockCategories.map((category) => ({
  title: category,
  family: BLOCKS_FAMILY,
  familyHref: "/docs/blocks",
  items: blocksIn(category).map((b) => ({ title: b.title, href: blockHref(b.slug), summary: b.summary })),
}));

export const nav: NavSection[] = [
  {
    title: "Start",
    items: [
      { title: "Introduction", href: "/docs", summary: "What Kairos is and the idea behind it." },
      { title: "Installation", href: "/docs/installation", summary: "Add Kairos to a Next.js app with the CLI or npm." },
      { title: "For agents", href: "/docs/agents", summary: "Manifest, llms.txt, registry and Markdown for coding agents." },
      { title: "Contributing", href: "/docs/contributing", summary: "How components are reviewed, the testing bar, and how to report a problem." },
      { title: "Brand", href: "/docs/brand", summary: "The K mark, lockups, colours, clear space and logo downloads." },
    ],
  },
  {
    title: "Foundations",
    items: [
      { title: "Colour", href: "/docs/foundations/color", summary: "Palettes, semantic roles and the contrast gate." },
      { title: "Typography", href: "/docs/foundations/typography", summary: "Three faces: display, interface and mono." },
      { title: "Motion", href: "/docs/foundations/motion", summary: "Springs, semantic motion tokens, choreography and motion tiers." },
      { title: "Icons", href: "/docs/foundations/icons", summary: "Bring your own icons: lucide, heroicons, an icon font or an image, sized and labelled for you." },
      { title: "Layout", href: "/docs/foundations/layout", summary: "Breakpoints, the 12-column grid and the spacing scale." },
      { title: "Elevation", href: "/docs/foundations/elevation", summary: "Tone, borders and printed shadows: four levels of depth." },
      { title: "Theming", href: "/docs/foundations/theming", summary: "Brand colour, radius, density and intensity: make Kairos yours." },
      { title: "Tokens", href: "/docs/foundations/tokens", summary: "DTCG JSON, CSS variables and Figma metadata." },
    ],
  },
  {
    title: "Integrations",
    items: [
      { title: "CallHuman", href: "/docs/integrations/callhuman", summary: "Let an agent phone a real person and show the call, live, in your UI." },
    ],
  },
  ...blockSections,
  ...componentSections,
];

export const allPages: NavItem[] = nav.flatMap((s) => s.items);
