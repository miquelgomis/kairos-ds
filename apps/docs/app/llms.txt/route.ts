import { blockHref, blocks } from "../../lib/blocks";
import { agentComponents, coreComponents, nav, REPO, SITE } from "../../lib/docs";

export const dynamic = "force-static";

/** llms.txt: an index of the docs for language models. https://llmstxt.org */
export function GET() {
  const pages = nav[0]!.items.concat(nav[1]!.items);
  const body = [
    "# Kairos",
    "",
    "> A design system for products built with AI, for Next.js (React 19, Tailwind CSS v4, Radix). Pine & Pink: pine green carries structure, pink marks what a person does (primary action, selection, focus, the decision an agent waits for), agent activity is a quiet green. Every component ships machine-readable metadata.",
    "",
    "Install: `npx kairos-ds init`, then `npx kairos-ds add <component>`. Or `npm i @kairos-ds/ui` and import `@kairos-ds/ui/styles.css` after Tailwind.",
    "Charts, the rich text editor, code highlighting with Markdown, and drag and drop come from optional entries (`@kairos-ds/ui/charts`, `/editor`, `/code`, `/dnd`) whose peers you install yourself: recharts; @tiptap/*; shiki, react-markdown, remark-gfm; @dnd-kit/*. Each component page names its entry.",
    "Rules for generated UI: use semantic tokens (bg-primary, text-muted-foreground), never palette primitives; one primary action per view; use Approval for any irreversible agent action; never move focus on the user's behalf.",
    `Made by Miquel Gomis (https://www.miquelgomis.es). MIT licence. About: ${SITE}/about. Changelog: ${SITE}/changelog.`,
    "",
    "## Docs",
    ...pages.map((p) => `- [${p.title}](${SITE}${p.href}): ${p.summary}`),
    "",
    "## Agent components",
    ...agentComponents.map((c) => `- [${c.name}](${SITE}/docs/components/${c.slug}.md): ${c.summary}`),
    "",
    "## Core components",
    ...coreComponents.map((c) => `- [${c.name}](${SITE}/docs/components/${c.slug}.md): ${c.summary}`),
    "",
    "## Blocks",
    "Whole pages and emails composed from the components above, to copy and adapt.",
    ...blocks.map((b) => `- [${b.title}](${SITE}${blockHref(b.slug)}): ${b.category}. ${b.summary} Uses ${b.uses.join(", ")}. Source: \`${b.source.fn}\` in ${REPO}/blob/main/${b.source.file}`),
    "",
    "## Optional",
    `- [Full docs in one file](${SITE}/llms-full.txt)`,
    `- [Component manifest (JSON)](${SITE}/kairos.manifest.json)`,
    `- [shadcn registry](${SITE}/r/index.json)`,
    `- [Design tokens (DTCG)](${SITE}/tokens/theme-dark.tokens.json)`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
