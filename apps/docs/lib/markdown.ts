import type { ComponentMeta } from "@kairos-ds/ui";
import { SITE, importOf } from "./docs";

const table = (head: string[], rows: string[][]) =>
  rows.length === 0
    ? ""
    : [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.map((c) => c.replace(/\|/g, "\\|")).join(" | ")} |`)].join("\n");

/** A component's documentation as Markdown: the same facts the page shows, for agents and for pasting. */
export function componentMarkdown(c: ComponentMeta): string {
  const out: string[] = [];
  out.push(`# ${c.name}`, "", c.summary, "");
  out.push(`- Kind: ${c.kind === "agent" ? "agent component" : "core component"}`);
  out.push(`- Install: \`npx kairos-ds add ${c.slug}\` or \`npx shadcn add ${SITE}/r/${c.slug}.json\``);
  const entry = importOf(c);
  out.push(`- Import: \`import { ${[...new Set(c.parts.map((p) => p.name).filter((n) => /^[A-Z]\w*$/.test(n)))].join(", ")} } from "${entry.from}"\``);
  if (entry.peers.length) out.push(`- Optional entry: first \`npm i ${entry.peers.join(" ")}\``);
  out.push(`- Docs: ${SITE}/docs/components/${c.slug}`, "");
  out.push("## Use it for", "", ...c.use.map((u) => `- ${u}`), "");
  if (c.avoid.length) out.push("## Don't use it for", "", ...c.avoid.map((u) => `- ${u}`), "");
  out.push("## Example", "", "```tsx", c.example, "```", "");
  out.push("## Anatomy", "", table(["Part", "data-slot", "Role"], c.parts.map((p) => [p.name, p.slot, p.description])), "");
  if (c.variants.length) out.push("## Variants", "", table(["Prop", "Values", "Default"], c.variants.map((v) => [v.name, v.values.join(", "), v.default])), "");
  if (c.props.length)
    out.push("## Props", "", table(["Prop", "Type", "Default", "Description"], c.props.map((p) => [p.name, `\`${p.type}\``, p.default ?? "", p.description])), "");
  if (c.states.length) out.push("## States", "", ...c.states.map((s) => `- \`${s}\``), "");
  out.push("## Accessibility", "");
  if (c.accessibility.role) out.push(`Role: ${c.accessibility.role}`, "");
  if (c.accessibility.keyboard.length) out.push(table(["Keys", "Action"], c.accessibility.keyboard.map((k) => [k.keys, k.action])), "");
  out.push(...c.accessibility.notes.map((n) => `- ${n}`), "");
  out.push("## Tokens", "", c.tokens.map((t) => `\`${t}\``).join(", "), "");
  if (c.motion.length) out.push("## Motion", "", c.motion.map((t) => `\`${t}\``).join(", "), "");
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}
