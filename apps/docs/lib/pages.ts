import type { CardShape } from "../app/_og/card";

/**
 * Titles, descriptions and social-card details for every hand-written page.
 * Component pages read theirs from the manifest instead. Descriptions are
 * written for search results: one or two concrete sentences, about 140–160 characters.
 */
export interface PageInfo {
  title: string;
  description: string;
  /** Small tag above the title on the social card. */
  overline: string;
  shape: CardShape;
  /** Repo paths whose last commit dates the page. */
  sources: string[];
  type?: "website" | "article";
}

const page = (dir: string) => `apps/docs/app/${dir}/page.tsx`;

export const pages = {
  "/docs": {
    title: "Introduction",
    description:
      "What Kairos is: an open-source design system for React, Next.js and Tailwind with core, agent and commerce components, design tokens and docs agents can read.",
    overline: "Start",
    shape: "bar",
    sources: [page("docs")],
    type: "website",
  },
  "/docs/installation": {
    title: "Installation",
    description:
      "Add Kairos to a Next.js app with React 19 and Tailwind CSS v4: install the npm package, or copy components into your code with the kairos-ds CLI and own them.",
    overline: "Start",
    shape: "bar",
    sources: [page("docs/installation")],
  },
  "/docs/agents": {
    title: "For agents",
    description:
      "How coding agents read Kairos: llms.txt, a JSON manifest of every component, a shadcn-compatible registry and a Markdown twin of each page, all from one source.",
    overline: "Start",
    shape: "agent",
    sources: [page("docs/agents")],
  },
  "/docs/foundations/color": {
    title: "Colour",
    description:
      "Kairos colour: eight OKLCH palettes mapped to semantic roles for dark and light themes, pink kept for human actions, and a contrast gate that checks every pair.",
    overline: "Foundations",
    shape: "wedge",
    sources: [page("docs/foundations/color")],
  },
  "/docs/foundations/typography": {
    title: "Typography",
    description:
      "Three faces in Kairos: Funnel Display for headings, Funnel Sans for the interface and DM Mono for code. Type tokens, sizes, weights and sentence-case rules.",
    overline: "Foundations",
    shape: "bar",
    sources: [page("docs/foundations/typography")],
  },
  "/docs/foundations/motion": {
    title: "Motion",
    description:
      "Motion in Kairos: spring tokens, enter and exit choreography, press and hover feedback, and reduced and off tiers so every animation respects user settings.",
    overline: "Foundations",
    shape: "quarter",
    sources: [page("docs/foundations/motion")],
  },
  "/docs/foundations/layout": {
    title: "Layout",
    description:
      "Layout in Kairos: five breakpoints, a 12-column grid and one spacing scale, with layout components that take the same responsive props on every screen size.",
    overline: "Foundations",
    shape: "core",
    sources: [page("docs/foundations/layout")],
  },
  "/docs/foundations/elevation": {
    title: "Elevation",
    description:
      "Depth in Kairos comes from tone, a 1px border and hard printed shadows tinted pine. Four levels, from the flat canvas to dialogs, and one scale of stacking layers.",
    overline: "Foundations",
    shape: "core",
    sources: [page("docs/foundations/elevation")],
  },
  "/docs/foundations/theming": {
    title: "Theming",
    description:
      "Re-theme Kairos with four dials: brand colour, radius, density and intensity. Presets, a live preview and a contrast gate that rejects colours that fail WCAG.",
    overline: "Foundations",
    shape: "quarter",
    sources: [page("docs/foundations/theming")],
  },
  "/docs/foundations/tokens": {
    title: "Tokens",
    description:
      "Kairos design tokens are written in TypeScript and exported as CSS variables for apps and DTCG JSON for Figma and other tools. File list and naming rules.",
    overline: "Foundations",
    shape: "bar",
    sources: [page("docs/foundations/tokens")],
  },
  "/docs/foundations/icons": {
    title: "Icons: bring your own",
    description:
      "Kairos ships no icon set. Buttons, tabs, menus, inputs and badges take icons from lucide, heroicons, phosphor, tabler, an icon font, an inline SVG or an image.",
    overline: "Foundations",
    shape: "wedge",
    sources: [page("docs/foundations/icons")],
  },
  "/docs/integrations/callhuman": {
    title: "CallHuman integration",
    description:
      "Phone a person from an AI agent with CallHuman and show the call in your UI with Kairos HumanCall: setup, MCP, REST, webhooks and status mapping.",
    overline: "Integrations",
    shape: "agent",
    sources: [page("docs/integrations/callhuman")],
  },
  "/docs/blocks": {
    title: "Blocks",
    description:
      "Whole pages and emails built from Kairos components: sign-in, account settings, stay search, directories, status pages, a post editor and 14 emails.",
    overline: "Blocks",
    shape: "kits",
    sources: [page("docs/blocks"), "apps/docs/lib/blocks.ts"],
  },
  "/docs/brand": {
    title: "Brand",
    description:
      "The Kairos mark, lockups, colours, type, clear space and misuse rules, with SVG and PNG downloads, favicons, avatars and banners for social accounts.",
    overline: "Brand",
    shape: "wedge",
    sources: [page("docs/brand")],
  },
  "/docs/contributing": {
    title: "Contributing and editorial policy",
    description:
      "How Kairos components are reviewed, the accessibility and testing bar each must pass, how the docs are written and kept accurate, and how to report a problem.",
    overline: "Project",
    shape: "bar",
    sources: [page("docs/contributing")],
  },
  "/about": {
    title: "About Kairos",
    description:
      "Why Kairos exists, who makes it and how it is built and maintained: open source under MIT, tested with axe, contrast-checked, and documented from the code.",
    overline: "About",
    shape: "core",
    sources: [page("about")],
    type: "website",
  },
  "/about/miquel-gomis": {
    title: "Miquel Gomis",
    description:
      "Miquel Gomis designs and maintains Kairos, the open-source design system for React, Next.js and Tailwind. What he works on here and where to find his work.",
    overline: "Author",
    shape: "agent",
    sources: [page("about/miquel-gomis")],
    type: "website",
  },
  "/changelog": {
    title: "Changelog",
    description:
      "Every change to Kairos, newest first, taken from the repository history: components, tokens, the CLI and the docs site, with package versions on npm.",
    overline: "Project",
    shape: "quarter",
    sources: [page("changelog")],
  },
} satisfies Record<string, PageInfo>;

export type PagePath = keyof typeof pages;
