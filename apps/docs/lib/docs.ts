import type { ComponentMeta } from "@kairos-ds/ui";
import manifestJson from "@kairos-ds/ui/manifest.json";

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
  items: NavItem[];
}

export const nav: NavSection[] = [
  {
    title: "Start",
    items: [
      { title: "Introduction", href: "/docs", summary: "What Kairos is and the idea behind it." },
      { title: "Installation", href: "/docs/installation", summary: "Add Kairos to a Next.js app with the CLI or npm." },
      { title: "For agents", href: "/docs/agents", summary: "Manifest, llms.txt, registry and Markdown for coding agents." },
    ],
  },
  {
    title: "Foundations",
    items: [
      { title: "Colour", href: "/docs/foundations/color", summary: "Palettes, semantic roles and the contrast gate." },
      { title: "Typography", href: "/docs/foundations/typography", summary: "Three voices: interface, machine and human." },
      { title: "Motion", href: "/docs/foundations/motion", summary: "Springs, semantic motion tokens and motion tiers." },
      { title: "Tokens", href: "/docs/foundations/tokens", summary: "DTCG JSON, CSS variables and Figma metadata." },
    ],
  },
  {
    title: "Agent components",
    items: agentComponents.map((c) => ({ title: c.name, href: `/docs/components/${c.slug}`, summary: c.summary })),
  },
  {
    title: "Core components",
    items: coreComponents.map((c) => ({ title: c.name, href: `/docs/components/${c.slug}`, summary: c.summary })),
  },
];

export const allPages: NavItem[] = nav.flatMap((s) => s.items);
