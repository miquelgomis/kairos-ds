import { blockHref, blocks } from "../../lib/blocks";
import { agentComponents, familyComponents, nav, REPO, SITE } from "../../lib/docs";
import { llmsAreaHref, llmsAreas } from "../../lib/llms";

export const dynamic = "force-static";

/** llms.txt: an index of the docs for language models. https://llmstxt.org */
export function GET() {
  const pages = nav[0]!.items.concat(nav[1]!.items);
  const body = [
    "# Kairos",
    "",
    "> A design system for products built with AI, for Next.js (React 19, Tailwind CSS v4, Radix). Pine & Pink: pine green carries structure, pink marks what a person does (primary action, selection, focus, the decision an agent waits for), agent activity is a quiet green. Every component ships machine-readable metadata.",
    "",
    "Install: `npx kairos-ds init`, then `npx kairos-ds add <component>`. Or `npm i @kairos-ds/ui` and import `@kairos-ds/ui/styles.css` after Tailwind. A CLI project (it has kairos.json) has no @kairos-ds/ui: import its copies (`@/components/ui/<name>`, helpers from `@/lib/kairos/<name>`, or the aliases in kairos.json). Each component's Markdown gives both imports.",
    "Charts, the rich text editor, code highlighting with Markdown, and drag and drop come from optional entries (`@kairos-ds/ui/charts`, `/editor`, `/code`, `/dnd`) whose peers you install yourself: recharts; @tiptap/*; shiki, react-markdown, remark-gfm; @dnd-kit/*. Each component page names its entry.",
    "Rules for generated UI: use semantic tokens (bg-primary, text-muted-foreground), never palette primitives; one primary action per view; use Approval for any irreversible agent action; never move focus on the user's behalf.",
    "MCP server for coding agents: `npx kairos-ds mcp` (search components, get props and examples, get tokens, check code against these rules). Claude Code: `claude mcp add kairos -- npx -y kairos-ds mcp`.",
    `Made by Miquel Gomis (https://www.miquelgomis.es). MIT licence. About: <${SITE}/about>; changelog: <${SITE}/changelog>`,
    "",
    "## Docs",
    ...pages.map((p) => `- [${p.title}](${SITE}${p.href}): ${p.summary}`),
    "",
    "## Agent components",
    ...agentComponents.map((c) => `- [${c.name}](${SITE}/docs/components/${c.slug}.md): ${c.summary}`),
    "",
    "## Core components",
    ...familyComponents("Core components").map((c) => `- [${c.name}](${SITE}/docs/components/${c.slug}.md): ${c.summary}`),
    "",
    "## Kits",
    "Components for one kind of product: commerce, accounts, booking, directories, reviews, marketing, status pages, email, back office.",
    ...familyComponents("Kits").map((c) => `- [${c.name}](${SITE}/docs/components/${c.slug}.md): ${c.summary}`),
    "",
    "## Component reference by area",
    "Each file holds the full Markdown of one area's components: use, example, anatomy, props, keyboard, tokens. Load only the areas you need.",
    ...llmsAreas.map((a) => `- [${a.title}](${SITE}${llmsAreaHref(a)}): ${a.family.replace(/ components$/, "")}, ${a.components.length} components`),
    "",
    "## Blocks",
    "Whole pages and emails composed from the components above, to copy and adapt.",
    ...blocks.map((b) => `- [${b.title}](${SITE}${blockHref(b.slug)}): ${b.category}. ${b.summary} Uses ${b.uses.join(", ")}. Source: \`${b.source.fn}\` in ${REPO}/blob/main/${b.source.file}`),
    "",
    "## Optional",
    `- [Full component reference in one file](${SITE}/llms-full.txt): every area above together, about 1 MB`,
    `- [Component manifest (JSON)](${SITE}/kairos.manifest.json)`,
    `- [Registry for npx kairos-ds add](${SITE}/r/index.json)`,
    `- [shadcn registry](${SITE}/r/shadcn/index.json): \`npx shadcn add ${SITE}/r/shadcn/<name>.json\` also installs @kairos-ds/tokens, imports its theme and brings Kairos's cn() as lib/kairos/utils.ts (add --overwrite where a name clashes with a shadcn component)`,
    `- [Design tokens (DTCG)](${SITE}/tokens/theme-dark.tokens.json)`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
