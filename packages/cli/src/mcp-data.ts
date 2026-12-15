import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, isAbsolute, join, resolve } from "node:path";

/** The parts of a component's meta the MCP tools read. The full shape lives in @kairos-ds/ui (ComponentMeta). */
export interface ManifestComponent {
  name: string;
  slug: string;
  kind: "core" | "agent";
  group?: string;
  summary: string;
  use: string[];
  avoid: string[];
  parts: { name: string; slot: string; description: string }[];
  variants: { name: string; values: string[]; default: string }[];
  props: { name: string; type: string; default?: string; description: string }[];
  states: string[];
  tokens: string[];
  motion: string[];
  accessibility: { role?: string; keyboard: { keys: string; action: string }[]; notes: string[] };
  registryDependencies?: string[];
  dependencies?: string[];
  example: string;
  importPath?: string;
  /** What the module exports from its entry, parts first. From 0.4.3; older manifests fall back to part names. */
  exports?: string[];
}

export interface Manifest {
  name: string;
  version: string;
  components: ManifestComponent[];
}

/** dist/exports.json: what each entry exports at runtime, and every exported type name. From 0.4.0. */
export interface ExportsIndex {
  version: string;
  entries: Record<string, string[]>;
  types: string[];
}

export interface LoadedManifest {
  manifest: Manifest;
  /** Where it came from: a file path or a URL. */
  source: string;
  /** Null when the manifest predates exports.json; validate_code then falls back to component names. */
  exports: ExportsIndex | null;
}

export const SITE = "https://kairos.miquelgomis.es";
export const ROOT_ENTRY = "@kairos-ds/ui";

/** Optional entries and the peers each needs. Kept in step with @kairos-ds/ui's peerDependencies (tested). */
export const entryPeers: Record<string, readonly string[]> = {
  "@kairos-ds/ui/charts": ["recharts"],
  "@kairos-ds/ui/editor": [
    "@tiptap/react",
    "@tiptap/pm",
    "@tiptap/starter-kit",
    "@tiptap/extensions",
    "@tiptap/extension-list",
    "@tiptap/extension-table",
    "@tiptap/extension-image",
    "@tiptap/extension-mention",
    "@tiptap/extension-bubble-menu",
    "@tiptap/extension-floating-menu",
    "@tiptap/suggestion",
  ],
  "@kairos-ds/ui/code": ["shiki", "react-markdown", "remark-gfm"],
  "@kairos-ds/ui/dnd": ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/modifiers", "@dnd-kit/utilities"],
};

export const entryOf = (c: Pick<ManifestComponent, "importPath">) => c.importPath ?? ROOT_ENTRY;

/** The installed @kairos-ds/ui manifest, looking up from cwd like Node's resolver. */
export function findLocalManifest(cwd: string): string | null {
  let dir = resolve(cwd);
  for (;;) {
    // The package ships it in dist/ (exported as @kairos-ds/ui/manifest.json); the root path is a fallback.
    for (const file of [join(dir, "node_modules", "@kairos-ds", "ui", "dist", "manifest.json"), join(dir, "node_modules", "@kairos-ds", "ui", "manifest.json")]) {
      if (existsSync(file)) return file;
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/**
 * Load the manifest: an explicit path or URL, else the version installed in the project (so answers
 * match the code the project runs), else the latest published one on the docs site.
 */
export async function loadManifest(cwd: string, explicit?: string): Promise<LoadedManifest> {
  const source = explicit ?? findLocalManifest(cwd) ?? `${SITE}/kairos.manifest.json`;
  let manifest: Manifest;
  let exportsSource: string;
  if (/^https?:\/\//.test(source)) {
    const res = await fetch(source);
    if (!res.ok) throw new Error(`Could not fetch the Kairos manifest from ${source}: HTTP ${res.status}`);
    manifest = (await res.json()) as Manifest;
    exportsSource = source.replace(/(?:kairos\.)?manifest\.json$/, (m) => m.replace("manifest", "exports"));
  } else {
    const file = isAbsolute(source) ? source : resolve(cwd, source);
    manifest = JSON.parse(await readFile(file, "utf8")) as Manifest;
    exportsSource = join(dirname(file), "exports.json");
  }
  if (!Array.isArray(manifest.components)) throw new Error(`${source} is not a Kairos manifest.`);
  return { manifest, source, exports: await loadExports(exportsSource) };
}

async function loadExports(source: string): Promise<ExportsIndex | null> {
  try {
    const json = (
      /^https?:\/\//.test(source) ? await fetch(source).then((r) => (r.ok ? r.json() : null)) : JSON.parse(await readFile(source, "utf8"))
    ) as ExportsIndex | null;
    return json && typeof json.entries === "object" && Array.isArray(json.types) ? json : null;
  } catch {
    return null;
  }
}

/** Lower case, no accents, words only. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const stopWords = new Set(["a", "an", "the", "for", "with", "of", "to", "and", "or", "in", "on", "my", "i", "need", "want", "component", "components", "ui"]);
/** Light suffix stripping so "approve", "approval" and "approving" meet; keeps at least four letters. */
const suffixes = ["ations", "ation", "ings", "ing", "ions", "ion", "als", "al", "ers", "er", "es", "ed", "s", "e"];
const stem = (w: string) => {
  for (const suf of suffixes) if (w.endsWith(suf) && w.length - suf.length >= 4) return w.slice(0, -suf.length);
  return w;
};

/** Exported PascalCase names a component documents (its parts), e.g. Combobox, BarChart. */
export const exportNames = (c: ManifestComponent) => c.exports ?? [...new Set(c.parts.map((p) => p.name).filter((n) => /^[A-Z]\w*$/.test(n)))];

/** Find a component by slug, name or exported part name, ignoring case and separators. */
export function findComponent(components: ManifestComponent[], query: string): ManifestComponent | undefined {
  const q = normalize(query).replace(/ /g, "");
  if (!q) return undefined;
  const key = (s: string) => normalize(s).replace(/ /g, "");
  const exact = components.find((c) => key(c.slug) === q || key(c.name) === q);
  if (exact) return exact;
  // A part name only names a component when one component exports it: "Trigger" is ambiguous.
  const owners = componentsExporting(components, query);
  return owners.length === 1 ? owners[0] : undefined;
}

/** Components whose module exports this name (ignoring case and separators). */
export function componentsExporting(components: ManifestComponent[], name: string): ManifestComponent[] {
  const key = (s: string) => normalize(s).replace(/ /g, "");
  const q = key(name);
  return q ? components.filter((c) => exportNames(c).some((n) => key(n) === q)) : [];
}

/** Rank components for a need written in plain words ("searchable country select"). */
export function searchComponents(components: ManifestComponent[], query: string, limit = 8): { component: ManifestComponent; score: number }[] {
  const phrase = normalize(query);
  const words = phrase.split(" ").filter((w) => w && !stopWords.has(w)).map(stem);
  if (!phrase) return [];
  const results = components.map((c) => {
    const name = normalize(`${c.name} ${c.slug.replace(/-/g, " ")}`);
    const nameWords = name.split(" ").map(stem);
    const summary = normalize(c.summary);
    const use = normalize(c.use.join(" "));
    const group = normalize(c.group ?? "");
    const parts = normalize(exportNames(c).join(" ").replace(/([a-z])([A-Z])/g, "$1 $2"));
    let score = 0;
    if (normalize(c.slug.replace(/-/g, " ")) === phrase || normalize(c.name) === phrase) score += 100;
    else if (name.includes(phrase)) score += 40;
    for (const w of words) {
      if (nameWords.some((n) => n === w)) score += 14;
      else if (nameWords.some((n) => n.startsWith(w))) score += 8;
      if (group.split(" ").some((g) => stem(g) === w)) score += 6;
      if (summary.includes(w)) score += 5;
      if (use.includes(w)) score += 4;
      if (parts.includes(w)) score += 2;
      if (w === "agent" && c.kind === "agent") score += 6;
    }
    return { component: c, score };
  });
  const ranked = results.filter((r) => r.score > 0).sort((a, b) => b.score - a.score || a.component.name.localeCompare(b.component.name));
  // Drop the long tail: a match a fifth as strong as the best is noise, not an alternative.
  const floor = (ranked[0]?.score ?? 0) * 0.2;
  return ranked.filter((r) => r.score >= floor).slice(0, limit);
}

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
const table = (head: string[], rows: string[][]) =>
  rows.length === 0
    ? ""
    : [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`)].join("\n");

/** A component's documentation as Markdown: the facts its docs page shows. */
export function componentMarkdown(c: ManifestComponent): string {
  const entry = entryOf(c);
  const peers = entryPeers[entry] ?? [];
  const out: string[] = [`# ${c.name}`, "", c.summary, ""];
  out.push(`- Kind: ${c.kind === "agent" ? "agent component" : "core component"}${c.group ? `, ${c.group}` : ""}`);
  out.push(`- Import: \`import { ${exportNames(c).join(", ")} } from "${entry}"\``);
  if (peers.length) out.push(`- Optional entry: install its peers first, \`npm i ${peers.join(" ")}\``);
  out.push(`- Or copy the source: \`npx kairos-ds add ${c.slug}\``);
  out.push(`- Docs: ${SITE}/docs/components/${c.slug}`, "");
  out.push("## Use it for", "", ...c.use.map((u) => `- ${u}`), "");
  if (c.avoid.length) out.push("## Don't use it for", "", ...c.avoid.map((u) => `- ${u}`), "");
  out.push("## Example", "", "```tsx", c.example, "```", "");
  out.push("## Anatomy", "", table(["Part", "data-slot", "Role"], c.parts.map((p) => [p.name, p.slot, p.description])), "");
  if (c.variants.length) out.push("## Variants", "", table(["Prop", "Values", "Default"], c.variants.map((v) => [v.name, v.values.join(", "), v.default])), "");
  if (c.props.length) out.push("## Props", "", table(["Prop", "Type", "Default", "Description"], c.props.map((p) => [p.name, `\`${p.type}\``, p.default ?? "", p.description])), "");
  if (c.states.length) out.push("## States", "", ...c.states.map((s) => `- \`${s}\``), "");
  out.push("## Accessibility", "");
  if (c.accessibility.role) out.push(`Role: ${c.accessibility.role}`, "");
  if (c.accessibility.keyboard.length) out.push(table(["Keys", "Action"], c.accessibility.keyboard.map((k) => [k.keys, k.action])), "");
  out.push(...c.accessibility.notes.map((n) => `- ${n}`), "");
  out.push("## Tokens", "", c.tokens.map((t) => `\`${t}\``).join(", "), "");
  if (c.motion.length) out.push("## Motion", "", c.motion.map((t) => `\`${t}\``).join(", "), "");
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
