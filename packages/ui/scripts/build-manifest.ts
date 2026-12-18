/**
 * Compiles every src/components/*.meta.ts into dist/manifest.json and writes
 * a shadcn-compatible registry (dist/registry/*.json) with the component
 * source inlined, so `kairos-ds add` and `shadcn add` can both install it.
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { familyOf, type ComponentMeta } from "../src/lib/meta.ts";
import { importSpecifiers } from "./import-specifiers.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const componentsDir = join(root, "src/components");
const dist = join(root, "dist");
const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as { version: string };

/**
 * Optional entries (src/<entry>.ts → @kairos-ds/ui/<entry>): components that need
 * an optional peer. Everything else is exported from the root entry.
 */
const optionalEntries = ["charts", "editor", "code", "dnd"] as const;
const entryOf = new Map<string, string>();
for (const entry of optionalEntries) {
  const source = await readFile(join(root, "src", `${entry}.ts`), "utf8");
  for (const [, slug] of source.matchAll(/export \* from "\.\/components\/([\w-]+)\.tsx"/g)) entryOf.set(slug!, `@kairos-ds/ui/${entry}`);
}

const metaFiles = (await readdir(componentsDir)).filter((f) => f.endsWith(".meta.ts")).sort();
const components: ComponentMeta[] = [];
for (const file of metaFiles) {
  const mod = (await import(pathToFileURL(join(componentsDir, file)).href)) as { default: ComponentMeta };
  const meta = mod.default;
  if (`${meta.slug}.meta.ts` !== file) throw new Error(`${file}: slug "${meta.slug}" does not match the file name`);
  components.push({ ...meta, family: familyOf(meta), importPath: entryOf.get(meta.slug) ?? "@kairos-ds/ui" });
}

/** Library files every component may depend on, exposed as registry items. */
const libItems = [
  { name: "utils", file: "lib/cn.ts", target: "lib/utils.ts", dependencies: ["clsx", "tailwind-merge"] },
  { name: "slot", file: "lib/slot.tsx", target: "lib/kairos/slot.tsx", dependencies: ["radix-ui"] },
  { name: "activation-guard", file: "lib/activation-guard.tsx", target: "lib/kairos/activation-guard.tsx", dependencies: ["radix-ui"] },
  { name: "icons", file: "lib/icons.tsx", target: "lib/kairos/icons.tsx", dependencies: [] },
  { name: "surface", file: "lib/surface.ts", target: "lib/kairos/surface.ts", dependencies: [] },
  { name: "status", file: "lib/status.tsx", target: "lib/kairos/status.tsx", dependencies: [], registryDependencies: ["utils"] },
  { name: "time", file: "lib/time.ts", target: "lib/kairos/time.ts", dependencies: [] },
  { name: "announce", file: "lib/announce.ts", target: "lib/kairos/announce.ts", dependencies: [] },
  { name: "format", file: "lib/format.ts", target: "lib/kairos/format.ts", dependencies: [] },
  { name: "date-helpers", file: "lib/date-helpers.ts", target: "lib/kairos/date-helpers.ts", dependencies: [], registryDependencies: ["format"] },
  { name: "callhuman", file: "lib/callhuman.ts", target: "lib/kairos/callhuman.ts", dependencies: [] },
  { name: "diff", file: "lib/diff.ts", target: "lib/kairos/diff.ts", dependencies: [] },
  { name: "status-page", file: "lib/status-page.ts", target: "lib/kairos/status-page.ts", dependencies: [] },
  { name: "sticky-core", file: "lib/sticky.ts", target: "lib/kairos/sticky.ts", dependencies: [] },
  { name: "review-jsonld", file: "lib/review-jsonld.ts", target: "lib/kairos/review-jsonld.ts", dependencies: [] },
  { name: "review-figures", file: "lib/review-figures.ts", target: "lib/kairos/review-figures.ts", dependencies: [] },
  { name: "countries", file: "lib/countries.ts", target: "lib/kairos/countries.ts", dependencies: [] },
  { name: "flags", file: "lib/flags.ts", target: "lib/kairos/flags.ts", dependencies: [] },
  { name: "email-tokens", file: "lib/email-tokens.ts", target: "lib/kairos/email-tokens.ts", dependencies: [] },
  { name: "email-check", file: "lib/email-check.ts", target: "lib/kairos/email-check.ts", dependencies: [] },
  { name: "emoji-data", file: "lib/emoji-data.ts", target: "lib/kairos/emoji-data.ts", dependencies: [] },
  { name: "emoji-core", file: "lib/emoji.ts", target: "lib/kairos/emoji.ts", dependencies: [], registryDependencies: ["emoji-data"] },
  { name: "csv", file: "lib/csv.ts", target: "lib/kairos/csv.ts", dependencies: [] },
  { name: "chart-core", file: "lib/chart-core.tsx", target: "lib/kairos/chart-core.tsx", dependencies: [] },
  { name: "editor-context", file: "lib/editor-context.ts", target: "lib/kairos/editor-context.ts", dependencies: [] },
  { name: "object-url", file: "lib/object-url.ts", target: "lib/kairos/object-url.ts", dependencies: [] },
  { name: "omit", file: "lib/omit.ts", target: "lib/kairos/omit.ts", dependencies: [] },
  { name: "initials", file: "lib/initials.ts", target: "lib/kairos/initials.ts", dependencies: [] },
  { name: "url", file: "lib/url.ts", target: "lib/kairos/url.ts", dependencies: [] },
  { name: "files", file: "lib/files.ts", target: "lib/kairos/files.ts", dependencies: [] },
  { name: "basic-markdown", file: "lib/basic-markdown.tsx", target: "lib/kairos/basic-markdown.tsx", dependencies: [], registryDependencies: ["utils"] },
  { name: "popover-tab", file: "lib/popover-tab.ts", target: "lib/kairos/popover-tab.ts", dependencies: [] },
  { name: "theme-script", file: "lib/theme-script.ts", target: "lib/kairos/theme-script.ts", dependencies: [] },
  { name: "direction", file: "lib/direction.ts", target: "lib/kairos/direction.ts", dependencies: [] },
  { name: "form-reset", file: "lib/form-reset.ts", target: "lib/kairos/form-reset.ts", dependencies: [] },
  { name: "sticky-focus", file: "lib/sticky-focus.ts", target: "lib/kairos/sticky-focus.ts", dependencies: [] },
  { name: "media-playlist", file: "lib/media-playlist.ts", target: "lib/kairos/media-playlist.ts", dependencies: [] },
  { name: "lyrics", file: "lib/lyrics.ts", target: "lib/kairos/lyrics.ts", dependencies: [] },
  { name: "subtitles", file: "lib/subtitles.ts", target: "lib/kairos/subtitles.ts", dependencies: [] },
];

const libByFile = new Map(libItems.map((l) => [l.file.replace(/^lib\//, "").replace(/\.tsx?$/, ""), l.name]));
const IGNORED_PACKAGES = new Set(["react", "react-dom"]);

/**
 * What a source file actually imports: Kairos registry items (libs and components) and npm packages.
 * Unioned with the meta so a copied component always brings what it needs, even if the meta forgot.
 */
function detectImports(source: string, from: "lib" | "components") {
  const registry = new Set<string>();
  const npm = new Set<string>();
  for (const spec of importSpecifiers(source)) {
    const lib = /^(?:\.\.\/lib|\.)\/([\w-]+)\.tsx?$/.exec(spec);
    const comp = /^(?:\.\.\/components|\.)\/([\w-]+)\.tsx?$/.exec(spec);
    if (from === "components" && spec.startsWith("../lib/") && lib?.[1]) {
      const name = libByFile.get(lib[1]);
      if (!name) throw new Error(`unregistered lib file imported: ${spec}. Add it to libItems in build-manifest.ts.`);
      registry.add(name);
    } else if (from === "lib" && spec.startsWith("./") && lib?.[1]) {
      const name = libByFile.get(lib[1]);
      if (!name) throw new Error(`unregistered lib file imported: ${spec}. Add it to libItems in build-manifest.ts.`);
      registry.add(name);
    } else if (from === "components" && spec.startsWith("./") && comp?.[1]) {
      registry.add(comp[1]);
    } else if (from === "lib" && spec.startsWith("../components/") && comp?.[1]) {
      registry.add(comp[1]);
    } else if (!spec.startsWith(".") && !spec.startsWith("node:")) {
      const pkgName = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : (spec.split("/")[0] ?? spec);
      if (!IGNORED_PACKAGES.has(pkgName)) npm.add(pkgName);
    }
  }
  return { registry, npm };
}

const known = new Set([...libItems.map((l) => l.name), ...components.map((c) => c.slug)]);
for (const meta of components) {
  for (const dep of meta.registryDependencies) {
    if (!known.has(dep)) throw new Error(`${meta.slug}: unknown registry dependency "${dep}"`);
  }
}

/**
 * Rewrite package-relative imports to the aliases shadcn-style projects use,
 * so the copied source compiles in an app: @/lib/utils, @/lib/kairos/<name>, @/components/ui/<name>.
 */
export function toAppImports(source: string, from: "lib" | "components"): string {
  // Static imports (from "…") and dynamic ones (import("…")) alike.
  const out = source
    .replace(/(from |import\()"\.\.\/lib\/cn\.ts"/g, '$1"@/lib/utils"')
    .replace(/(from |import\()"\.\/cn\.ts"/g, '$1"@/lib/utils"')
    .replace(/(from |import\()"\.\.\/lib\/([\w-]+)\.tsx?"/g, '$1"@/lib/kairos/$2"')
    .replace(/(from |import\()"\.\.\/components\/([\w-]+)\.tsx?"/g, '$1"@/components/ui/$2"')
    // "./x" is a sibling: another lib file for lib/, another component for components/.
    .replace(/(from |import\()"\.\/([\w-]+)\.tsx?"/g, from === "lib" ? '$1"@/lib/kairos/$2"' : '$1"@/components/ui/$2"');
  const left = /(?:from |import\()"\.\.?\/[^"]*"/.exec(out);
  if (left) throw new Error(`relative import left after rewriting: ${left[0]}`);
  return out;
}

await mkdir(join(dist, "registry"), { recursive: true });

/**
 * What each entry really exports, read from the built JavaScript, plus every exported type name.
 * The MCP server's validate_code uses it to catch imports from the wrong entry and invented names.
 * A separate file so the docs site, which bundles the manifest, doesn't carry it.
 */
const entryExports: Record<string, string[]> = {};
for (const [entry, file] of [["@kairos-ds/ui", "index"], ...optionalEntries.map((e) => [`@kairos-ds/ui/${e}`, e])] as const) {
  const mod = (await import(pathToFileURL(join(dist, `${file}.js`)).href)) as Record<string, unknown>;
  entryExports[entry] = Object.keys(mod).filter((k) => k !== "default").sort();
}
const typeNames = new Set<string>();
async function collectTypes(dir: string) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await collectTypes(path);
    else if (entry.name.endsWith(".d.ts")) {
      const text = await readFile(path, "utf8");
      for (const [, name] of text.matchAll(/export (?:declare )?(?:interface|type|enum) (\w+)/g)) typeNames.add(name!);
      for (const [, list] of text.matchAll(/export type \{([^}]*)\}/g)) for (const n of list!.split(",")) typeNames.add(n.trim().split(/\s+as\s+/).pop()!);
    }
  }
}
await collectTypes(dist);
typeNames.delete("");

/**
 * The type names a declaration file exports, following its re-exports (export * from, export { T } from,
 * export type { T } from) through dist: where each type can be imported from. validate_code checks
 * `import type { EditorValue } from "@kairos-ds/ui"` against it, and the MCP places a type in an
 * example on the copy that exports it.
 */
const declarationTypes = new Map<string, Set<string>>();
async function typesOfDeclaration(file: string): Promise<Set<string>> {
  const cached = declarationTypes.get(file);
  if (cached) return cached;
  const out = new Set<string>();
  declarationTypes.set(file, out); // a cycle ends here
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch {
    return out;
  }
  const target = (spec: string) => (spec.startsWith(".") ? join(file, "..", `${spec.replace(/\.(?:d\.ts|tsx?|jsx?)$/, "")}.d.ts`) : null);
  const local = new Set<string>();
  for (const [, name] of text.matchAll(/^(?:export\s+)?(?:declare\s+)?(?:interface|type|enum)\s+([\w$]+)/gm)) local.add(name!);
  for (const [, name] of text.matchAll(/^export\s+(?:declare\s+)?(?:interface|type|enum)\s+([\w$]+)/gm)) out.add(name!);
  for (const [, typeOnly, list, , spec] of text.matchAll(/^export\s+(type\s+)?\{([^}]*)\}(\s*from\s*["']([^"']+)["'])?/gm)) {
    const from = spec ? target(spec) : null;
    const theirs = from ? await typesOfDeclaration(from) : local;
    for (const raw of list!.split(",")) {
      const item = raw.trim();
      if (!item) continue;
      const isType = !!typeOnly || /^type\s/.test(item);
      const [name, alias] = item.replace(/^type\s+/, "").split(/\s+as\s+/).map((x) => x.trim());
      if (isType || theirs.has(name!)) out.add((alias ?? name)!);
    }
  }
  for (const [, spec] of text.matchAll(/^export\s+\*\s+from\s*["']([^"']+)["']/gm)) {
    const from = target(spec!);
    if (from) for (const name of await typesOfDeclaration(from)) out.add(name);
  }
  return out;
}
// Every module a subpath reaches (@kairos-ds/ui/button, @kairos-ds/ui/lib/format) and what it exports:
// the subpath an error message suggests must be checkable too.
const moduleExports: Record<string, string[]> = {};
for (const [dir, prefix] of [["components", "@kairos-ds/ui/"], ["lib", "@kairos-ds/ui/lib/"]] as const) {
  for (const file of (await readdir(join(dist, dir))).filter((f) => f.endsWith(".js")).sort()) {
    const mod = (await import(pathToFileURL(join(dist, dir, file)).href)) as Record<string, unknown>;
    moduleExports[`${prefix}${file.slice(0, -3)}`] = Object.keys(mod).filter((k) => k !== "default").sort();
  }
}
// The type names each entry and each subpath module exports (since 0.4.6): a type lives where it is
// exported, like a value; `types` alone can't tell the root entry from @kairos-ds/ui/editor.
const entryTypes: Record<string, string[]> = {};
for (const [entry, file] of [["@kairos-ds/ui", "index"], ...optionalEntries.map((e) => [`@kairos-ds/ui/${e}`, e])] as const) {
  entryTypes[entry] = [...(await typesOfDeclaration(join(dist, `${file}.d.ts`)))].filter((n) => !entryExports[entry]!.includes(n)).sort();
}
const moduleTypes: Record<string, string[]> = {};
for (const key of Object.keys(moduleExports)) {
  const file = join(dist, key.startsWith("@kairos-ds/ui/lib/") ? "lib" : "components", `${key.split("/").pop()}.d.ts`);
  moduleTypes[key] = [...(await typesOfDeclaration(file))].filter((n) => !moduleExports[key]!.includes(n)).sort();
}
// @kairos-ds/tokens: its type names and subpaths, which the runtime module can't tell.
const tokensDist = join(root, "../tokens/dist");
const tokenTypes = new Set<string>();
for (const file of (await readdir(tokensDist)).filter((f) => f.endsWith(".d.ts"))) {
  const text = await readFile(join(tokensDist, file), "utf8");
  for (const [, name] of text.matchAll(/export (?:declare )?(?:interface|type|enum) (\w+)/g)) tokenTypes.add(name!);
}
const tokensPkg = JSON.parse(await readFile(join(root, "../tokens/package.json"), "utf8")) as { exports: Record<string, unknown> };
await writeFile(
  join(dist, "exports.json"),
  `${JSON.stringify({
    version: pkg.version,
    entries: entryExports,
    types: [...typeNames].sort(),
    modules: moduleExports,
    entryTypes,
    moduleTypes,
    tokens: { types: [...tokenTypes].sort(), subpaths: Object.keys(tokensPkg.exports).filter((k) => k !== ".").map((k) => k.slice(2)) },
  })}\n`,
);

/**
 * What a component's module really exports from its entry, in reading order: the parts the meta
 * documents first, then the rest (toast(), hooks). The import line in the docs and the MCP comes
 * from this, never from parts[] alone, which also names anatomy that is not an export.
 */
for (const meta of components) {
  const mod = (await import(pathToFileURL(join(dist, "components", `${meta.slug}.js`)).href)) as Record<string, unknown>;
  const entry = new Set(entryExports[meta.importPath ?? "@kairos-ds/ui"] ?? []);
  const runtime = Object.keys(mod).filter((k) => k !== "default" && entry.has(k));
  const documented = meta.parts.map((p) => p.name).filter((n) => runtime.includes(n));
  const exports = [...new Set([...documented, ...runtime])];
  if (!exports.length) throw new Error(`${meta.slug}: its module exports nothing from ${meta.importPath}`);
  (meta as ComponentMeta & { exports: string[] }).exports = exports;
}

/**
 * The ranges this build was tested with, so `kairos-ds add` installs radix-ui@^1.8.4, not whatever
 * is latest when someone runs an old CLI. In meta (the shadcn schema allows any meta): a released
 * CLI that predates it reads dependencies as bare names, as before.
 */
const tokensVersion = (JSON.parse(await readFile(join(root, "../tokens/package.json"), "utf8")) as { version: string }).version;
const ranges: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries({ ...(pkg as { dependencies?: Record<string, string> }).dependencies, ...(pkg as { peerDependencies?: Record<string, string> }).peerDependencies }).filter(
      ([, range]) => !range.startsWith("workspace:"),
    ),
  ),
  "@kairos-ds/tokens": `^${tokensVersion}`,
};
const versionsOf = (deps: string[], extra: string[] = []) =>
  Object.fromEntries([...deps, ...extra].filter((d) => ranges[d]).map((d) => [d, ranges[d]!]));

const registryItems = [];
for (const lib of libItems) {
  const raw = await readFile(join(root, "src", lib.file), "utf8");
  const found = detectImports(raw, "lib");
  found.registry.delete(lib.name);
  const content = toAppImports(raw, "lib");
  const item = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: lib.name,
    type: "registry:lib",
    dependencies: [...new Set([...lib.dependencies, ...found.npm])].sort(),
    registryDependencies: [...new Set([...(("registryDependencies" in lib ? lib.registryDependencies : undefined) ?? []), ...found.registry])].sort(),
    files: [{ path: lib.file, type: "registry:lib", target: lib.target, content }],
    // init installs the tokens next to cn(): their range travels with the utils item.
    meta: { versions: versionsOf([...new Set([...lib.dependencies, ...found.npm])], lib.name === "utils" ? ["@kairos-ds/tokens"] : []) },
  };
  registryItems.push(item);
}
for (const meta of components) {
  const path = `components/${meta.slug}.tsx`;
  const raw = await readFile(join(root, "src", path), "utf8");
  const found = detectImports(raw, "components");
  found.registry.delete(meta.slug);
  const content = toAppImports(raw, "components");
  registryItems.push({
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: meta.slug,
    type: "registry:ui",
    title: meta.name,
    description: meta.summary,
    // What the file imports, nothing more: a hand-written list in the meta drifts (an Accordion user
    // doesn't need radix-ui itself; Accordion brings it).
    dependencies: [...found.npm].sort(),
    registryDependencies: [...found.registry].sort(),
    files: [{ path, type: "registry:ui", content }],
    meta: { kind: meta.kind, importPath: entryOf.get(meta.slug) ?? "@kairos-ds/ui", versions: versionsOf([...found.npm]) },
  });
}
// Every @/ import an item copies must resolve to a file that the item or its registry dependencies install.
{
  const byName = new Map(registryItems.map((i) => [i.name, i]));
  const provider = new Map<string, string>([["@/lib/utils", "utils"]]);
  for (const lib of libItems) provider.set(`@/${lib.target.replace(/\.tsx?$/, "")}`, lib.name);
  for (const meta of components) provider.set(`@/components/ui/${meta.slug}`, meta.slug);
  const closure = (name: string, acc = new Set<string>()) => {
    if (acc.has(name)) return acc;
    acc.add(name);
    for (const d of byName.get(name)?.registryDependencies ?? []) closure(d, acc);
    return acc;
  };
  for (const item of registryItems) {
    const installed = closure(item.name);
    for (const [, spec] of item.files[0]!.content.matchAll(/(?:from |import\()"(@\/[^"]+)"/g)) {
      const owner = provider.get(spec!);
      if (!owner) throw new Error(`${item.name}: imports ${spec}, which no registry item installs`);
      if (!installed.has(owner)) throw new Error(`${item.name}: imports ${spec} but does not depend on "${owner}"`);
    }
  }
}

// The manifest declares what the registry installs: one parse of the imports for both.
const itemOf = new Map(registryItems.map((i) => [i.name, i]));
for (const meta of components) {
  const item = itemOf.get(meta.slug);
  if (!item) continue;
  (meta as { registryDependencies: readonly string[] }).registryDependencies = item.registryDependencies;
  (meta as { dependencies: readonly string[] }).dependencies = item.dependencies;
}
/**
 * Each example starts with the imports it needs, so it compiles when copied
 * as is: Kairos names from their entry, lucide icons and React. Names the
 * example declares or already imports are left alone.
 */
const lucideNames = new Set(Object.keys((await import("lucide-react")) as Record<string, unknown>));
const reactHooks = new Set(["useState", "useEffect", "useRef", "useMemo", "useCallback", "useId", "useReducer", "useTransition", "useDeferredValue", "useLayoutEffect", "useActionState", "useOptimistic"]);
const entryOfName = new Map<string, string>();
for (const [entry, names] of Object.entries(entryExports)) for (const name of names) if (!entryOfName.has(name)) entryOfName.set(name, entry);
function withImports(example: string, ownEntry: string): string {
  const lines = example.split("\n");
  const existing = lines.filter((l) => /^import\s/.test(l));
  const body = lines.filter((l) => !/^import\s/.test(l)).join("\n");
  const code = body.replace(/\{?\/\*[\s\S]*?\*\/\}?/g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
  const imported = new Set(existing.flatMap((l) => [...(/\{([^}]*)\}/.exec(l)?.[1] ?? "").split(","), /^import\s+\*\s+as\s+(\w+)/.exec(l)?.[1] ?? "", /^import\s+(\w+)\s+from/.exec(l)?.[1] ?? ""]).map((n) => n.trim().replace(/^type\s+/, "").split(/\s+as\s+/).pop()!));
  const declared = new Set<string>();
  for (const [, name] of code.matchAll(/\b(?:const|let|var|function|class|type|interface)\s+([A-Za-z_$][\w$]*)/g)) declared.add(name!);
  for (const [, list] of code.matchAll(/\b(?:const|let|var)\s*[{[]([^}\]]*)[}\]]\s*=/g)) for (const part of list!.split(",")) declared.add(part.split(":").pop()!.split("=")[0]!.replace("...", "").trim());
  const used = new Set<string>();
  const valuePatterns = [
    /<\/?([A-Z][\w$]*)/g, // JSX elements and generic arguments
    /(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(/g, // calls
    /(?<![\w$.])([A-Za-z_$][\w$]*)\./g, // members: React.useState, dateRangePresets.lastDays
    /[{,(\[]\s*([A-Za-z_$][\w$]*)\s*[},)\]]/g, // values: icon={Plus}, [a, b], f(x)
    /(?:[=?]|=>|\breturn)\s*([A-Za-z_$][\w$]*)\s*(?=[;:,)}\n]|$)/g, // a = KONAMI; c ? EMAIL_EXISTS : undefined
  ];
  // A name used only as a type (t: Ticket) is the reader's own type, never an icon.
  const typePatterns = [/(?::|\bas|\bsatisfies|\bextends)\s+([A-Z][\w$]*)/g, /<([A-Z][\w$]*)[,>[]/g];
  const values = new Set<string>();
  const unspread = code.replace(/\.\.\./g, " ");
  for (const pattern of valuePatterns) for (const [, name] of unspread.matchAll(pattern)) {
    used.add(name!);
    values.add(name!);
  }
  for (const pattern of typePatterns) for (const [, name] of unspread.matchAll(pattern)) used.add(name!);
  const free = [...used].filter((n) => !declared.has(n) && !imported.has(n));
  const kairos = new Map<string, string[]>();
  const add = (entry: string, name: string) => kairos.set(entry, [...(kairos.get(entry) ?? []), name]);
  const icons: string[] = [];
  const hooks: string[] = [];
  for (const name of free.sort()) {
    const entry = entryOfName.get(name);
    if (entry) add(entry, name);
    else if (typeNames.has(name)) add(ownEntry, `type ${name}`);
    else if (reactHooks.has(name)) hooks.push(name);
    else if (/^[A-Z]/.test(name) && values.has(name) && lucideNames.has(name)) icons.push(name);
  }
  const header: string[] = [];
  if (/\bReact\./.test(code) && !imported.has("React")) header.push(`import * as React from "react";`);
  if (hooks.length) header.push(`import { ${hooks.join(", ")} } from "react";`);
  if (icons.length) header.push(`import { ${icons.join(", ")} } from "lucide-react";`);
  for (const [entry, names] of [...kairos].sort(([a], [b]) => a.length - b.length)) header.push(`import { ${names.join(", ")} } from "${entry}";`);
  if (!header.length) return example;
  return [...existing, ...header, "", body.replace(/^\n+/, "")].join("\n");
}
for (const meta of components) {
  (meta as { example: string }).example = withImports(meta.example, (meta as { importPath: string }).importPath);
}

const manifest = {
  $schema: "https://kairos.miquelgomis.es/schema/manifest.json",
  name: "@kairos-ds/ui",
  version: pkg.version,
  components,
};
await writeFile(join(dist, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

// One registry file per name: a lib and a component sharing a name would overwrite each other's JSON.
const seen = new Set<string>();
for (const item of registryItems) {
  if (seen.has(item.name)) throw new Error(`duplicate registry item name "${item.name}": rename the lib item (e.g. "${item.name}-core").`);
  seen.add(item.name);
}

for (const item of registryItems) {
  await writeFile(join(dist, "registry", `${item.name}.json`), `${JSON.stringify(item, null, 2)}\n`);
}
await writeFile(
  join(dist, "registry", "index.json"),
  `${JSON.stringify(
    {
      $schema: "https://ui.shadcn.com/schema/registry.json",
      name: "kairos",
      homepage: "https://kairos.miquelgomis.es",
      items: registryItems.map(({ files, ...rest }) => ({ ...rest, files: files.map(({ content: _c, ...f }) => f) })),
    },
    null,
    2,
  )}\n`,
);

/**
 * The shadcn CLI resolves a bare registryDependencies name against its own registry (ui.shadcn.com),
 * so `shadcn add` gets a copy of every item under /r/shadcn/ whose dependencies are absolute URLs.
 * /r/<name>.json keeps bare names, which every released kairos-ds CLI resolves against the
 * registry it was pointed at.
 *
 * cn() is not shadcn's: Kairos's knows the type scale (text-body-sm is a size, not a colour), and
 * shadcn's would drop text-primary-foreground next to it. A shadcn project already has its own
 * lib/utils.ts, which `shadcn add` skips, so the copy installs Kairos's as lib/kairos/utils.ts and
 * imports it from there: the project's cn() stays as it is.
 */
const shadcnBase = `${(process.env.KAIROS_SITE ?? "https://kairos.miquelgomis.es").replace(/\/$/, "")}/r/shadcn`;
/**
 * A shadcn project has its own theme, without the Kairos tokens, type scale and utilities
 * (text-ai, text-body, pressable, focus-ring...): every item brings @kairos-ds/tokens and
 * imports its theme into the project's CSS, as `npx kairos-ds init` does.
 */
const THEME_IMPORT = '@import "@kairos-ds/tokens/theme.css"';
const KAIROS_CN = "@/lib/kairos/utils";
// Pinned to the tokens this build was made with: unpinned, a package manager may reuse an old cached one.
const TOKENS = `@kairos-ds/tokens@^${tokensVersion}`;
const toShadcn = <T extends { name: string; registryDependencies: string[]; dependencies?: string[]; files: { content?: string; target?: string }[] }>(
  item: T,
) => ({
  ...item,
  dependencies: [...new Set([...(item.dependencies ?? []).map((d) => (ranges[d] ? `${d}@${ranges[d]}` : d)), TOKENS])],
  registryDependencies: item.registryDependencies.map((d) => `${shadcnBase}/${d}.json`),
  files: item.files.map((f) => ({
    ...f,
    ...(item.name === "utils" ? { target: "lib/kairos/utils.ts" } : {}),
    ...(f.content === undefined ? {} : { content: f.content.replaceAll('"@/lib/utils"', `"${KAIROS_CN}"`) }),
  })),
  css: { [THEME_IMPORT]: {} },
});
await rm(join(dist, "registry", "shadcn"), { recursive: true, force: true });
await mkdir(join(dist, "registry", "shadcn"));
for (const item of registryItems) {
  await writeFile(join(dist, "registry", "shadcn", `${item.name}.json`), `${JSON.stringify(toShadcn(item), null, 2)}\n`);
}
await writeFile(
  join(dist, "registry", "shadcn", "index.json"),
  `${JSON.stringify(
    {
      $schema: "https://ui.shadcn.com/schema/registry.json",
      name: "kairos",
      homepage: "https://kairos.miquelgomis.es",
      items: registryItems.map((item) => {
        const { files, ...rest } = toShadcn(item);
        return { ...rest, files: files.map(({ content: _c, ...f }) => f) };
      }),
    },
    null,
    2,
  )}\n`,
);

// Drop registry items for components that no longer exist (dist is rebuilt in place, not wiped).
const keep = new Set([...registryItems.map((i) => `${i.name}.json`), "index.json"]);
for (const file of await readdir(join(dist, "registry"))) {
  if (file !== "shadcn" && !keep.has(file)) await rm(join(dist, "registry", file));
}

console.log(`manifest: ${components.length} components; registry: ${registryItems.length} items`);
