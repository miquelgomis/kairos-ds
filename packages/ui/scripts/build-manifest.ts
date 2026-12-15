/**
 * Compiles every src/components/*.meta.ts into dist/manifest.json and writes
 * a shadcn-compatible registry (dist/registry/*.json) with the component
 * source inlined, so `kairos-ds add` and `shadcn add` can both install it.
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { ComponentMeta } from "../src/lib/meta.ts";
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
  components.push({ ...meta, importPath: entryOf.get(meta.slug) ?? "@kairos-ds/ui" });
}

/** Library files every component may depend on, exposed as registry items. */
const libItems = [
  { name: "utils", file: "lib/cn.ts", target: "lib/utils.ts", dependencies: ["clsx", "tailwind-merge"] },
  { name: "slot", file: "lib/slot.tsx", target: "lib/kairos/slot.tsx", dependencies: ["radix-ui"] },
  { name: "icons", file: "lib/icons.tsx", target: "lib/kairos/icons.tsx", dependencies: [] },
  { name: "surface", file: "lib/surface.ts", target: "lib/kairos/surface.ts", dependencies: [] },
  { name: "status", file: "lib/status.tsx", target: "lib/kairos/status.tsx", dependencies: [], registryDependencies: ["utils"] },
  { name: "time", file: "lib/time.ts", target: "lib/kairos/time.ts", dependencies: [] },
  { name: "announce", file: "lib/announce.ts", target: "lib/kairos/announce.ts", dependencies: [] },
  { name: "format", file: "lib/format.ts", target: "lib/kairos/format.ts", dependencies: [] },
  { name: "callhuman", file: "lib/callhuman.ts", target: "lib/kairos/callhuman.ts", dependencies: [] },
  { name: "status-page", file: "lib/status-page.ts", target: "lib/kairos/status-page.ts", dependencies: [] },
  { name: "sticky-core", file: "lib/sticky.ts", target: "lib/kairos/sticky.ts", dependencies: [] },
  { name: "review-jsonld", file: "lib/review-jsonld.ts", target: "lib/kairos/review-jsonld.ts", dependencies: [] },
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
  { name: "basic-markdown", file: "lib/basic-markdown.tsx", target: "lib/kairos/basic-markdown.tsx", dependencies: [], registryDependencies: ["utils"] },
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
export function toAppImports(source: string): string {
  return source
    .replace(/from "\.\.\/lib\/cn\.ts"/g, 'from "@/lib/utils"')
    .replace(/from "\.\.\/lib\/([\w-]+)\.tsx?"/g, 'from "@/lib/kairos/$1"')
    .replace(/from "\.\/lib\/([\w-]+)\.tsx?"/g, 'from "@/lib/kairos/$1"')
    .replace(/from "\.\/cn\.ts"/g, 'from "@/lib/utils"')
    .replace(/from "\.\.\/components\/([\w-]+)\.tsx?"/g, 'from "@/components/ui/$1"')
    .replace(/from "\.\/([\w-]+)\.tsx?"/g, 'from "@/components/ui/$1"');
}

const manifest = {
  $schema: "https://kairos.miquelgomis.es/schema/manifest.json",
  name: "@kairos-ds/ui",
  version: pkg.version,
  components,
};

await mkdir(join(dist, "registry"), { recursive: true });
await writeFile(join(dist, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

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
await writeFile(join(dist, "exports.json"), `${JSON.stringify({ version: pkg.version, entries: entryExports, types: [...typeNames].sort() })}\n`);

const registryItems = [];
for (const lib of libItems) {
  const raw = await readFile(join(root, "src", lib.file), "utf8");
  const found = detectImports(raw, "lib");
  found.registry.delete(lib.name);
  const content = toAppImports(raw);
  const item = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: lib.name,
    type: "registry:lib",
    dependencies: [...new Set([...lib.dependencies, ...found.npm])].sort(),
    registryDependencies: [...new Set([...(("registryDependencies" in lib ? lib.registryDependencies : undefined) ?? []), ...found.registry])].sort(),
    files: [{ path: lib.file, type: "registry:lib", target: lib.target, content }],
  };
  registryItems.push(item);
}
for (const meta of components) {
  const path = `components/${meta.slug}.tsx`;
  const raw = await readFile(join(root, "src", path), "utf8");
  const found = detectImports(raw, "components");
  found.registry.delete(meta.slug);
  const content = toAppImports(raw);
  registryItems.push({
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: meta.slug,
    type: "registry:ui",
    title: meta.name,
    description: meta.summary,
    dependencies: [...new Set([...meta.dependencies, ...found.npm])].sort(),
    registryDependencies: [...new Set([...meta.registryDependencies, ...found.registry])].sort(),
    files: [{ path, type: "registry:ui", content }],
    meta: { kind: meta.kind, importPath: entryOf.get(meta.slug) ?? "@kairos-ds/ui" },
  });
}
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

// Drop registry items for components that no longer exist (dist is rebuilt in place, not wiped).
const keep = new Set([...registryItems.map((i) => `${i.name}.json`), "index.json"]);
for (const file of await readdir(join(dist, "registry"))) {
  if (!keep.has(file)) await rm(join(dist, "registry", file));
}

console.log(`manifest: ${components.length} components; registry: ${registryItems.length} items`);
