import type { ComponentMeta } from "@kairos-ds/ui";
import { KIT_GROUPS } from "@kairos-ds/ui/lib/meta";
import manifestJson from "@kairos-ds/ui/manifest.json";
import { blockCategories, blockHref, blocksIn } from "./blocks";

export { REPO, SITE } from "./site";

export const manifest = manifestJson as unknown as { name: string; version: string; components: ComponentMeta[] };

/**
 * Optional package entries and the peers to install for each. Components that
 * need them are not exported from the root `@kairos-ds/ui` entry.
 */
export const entryPeers: Record<string, readonly string[]> = {
  "@kairos-ds/ui/charts": ["recharts"],
  "@kairos-ds/ui/editor": ["@tiptap/react", "@tiptap/pm", "@tiptap/starter-kit", "@tiptap/extensions", "@tiptap/extension-list", "@tiptap/extension-table", "@tiptap/extension-image", "@tiptap/extension-mention", "@tiptap/extension-bubble-menu", "@tiptap/extension-floating-menu", "@tiptap/suggestion"],
  "@kairos-ds/ui/code": ["shiki", "react-markdown", "remark-gfm"],
  "@kairos-ds/ui/dnd": ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/modifiers", "@dnd-kit/utilities"],
};

/** Where a component is imported from, and the peers that entry needs. */
export function importOf(c: Pick<ComponentMeta, "importPath">): { from: string; peers: readonly string[] } {
  const from = c.importPath ?? "@kairos-ds/ui";
  return { from, peers: entryPeers[from] ?? [] };
}

/**
 * One naming style for component pages, the sidebar, search, the pager, OG cards and llms.txt:
 * the component's PascalCase name, as you import it ("AccountHome", "AppShell", "SeoPreview").
 * Metas written in prose ("Account Home", "App shell") are normalised here; when an exported part
 * has the same letters, its exact casing wins ("SEO preview" → SeoPreview).
 */
export function displayName(c: Pick<ComponentMeta, "name" | "parts">): string {
  if (/^[A-Z][A-Za-z0-9]*$/.test(c.name)) return c.name;
  const joined = c.name
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join("");
  return c.parts.find((p) => p.name.toLowerCase() === joined.toLowerCase())?.name ?? joined;
}

export const components = manifest.components
  .map((c) => ({ ...c, name: displayName(c) }))
  .sort((a, b) => a.name.localeCompare(b.name));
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
  // The same groups the build marks as family "kits" in the manifest.
  { title: "Kits", groups: [...KIT_GROUPS] },
];

const knownGroups = new Set<string>(componentFamilies.flatMap((f) => f.groups));

/** A component's group, falling back to its kind for metas written before groups existed. */
export function groupOf(c: ComponentMeta): string {
  return c.group && knownGroups.has(c.group) ? c.group : c.kind === "agent" ? "Other agent" : "Other";
}

export function componentsIn(group: string): ComponentMeta[] {
  return components.filter((c) => groupOf(c) === group);
}

/**
 * The three families the home page counts (Core, Agent, Kits), by group. `kind` only says core or
 * agent, so kits count as core there; anything that states a "core" number uses these instead.
 */
export const familyComponents = (title: "Core components" | "Agent components" | "Kits") => {
  const family = ({ "Core components": "core", "Agent components": "agent", Kits: "kits" } as const)[title];
  return components.filter((c) => c.family === family);
};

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
