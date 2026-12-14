/**
 * Compiles every src/components/*.meta.ts into dist/manifest.json and writes
 * a shadcn-compatible registry (dist/registry/*.json) with the component
 * source inlined, so `kairos add` and `shadcn add` can both install it.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { ComponentMeta } from "../src/lib/meta.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const componentsDir = join(root, "src/components");
const dist = join(root, "dist");
const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as { version: string };

const metaFiles = (await readdir(componentsDir)).filter((f) => f.endsWith(".meta.ts")).sort();
const components: ComponentMeta[] = [];
for (const file of metaFiles) {
  const mod = (await import(pathToFileURL(join(componentsDir, file)).href)) as { default: ComponentMeta };
  const meta = mod.default;
  if (`${meta.slug}.meta.ts` !== file) throw new Error(`${file}: slug "${meta.slug}" does not match the file name`);
  components.push(meta);
}

/** Library files every component may depend on, exposed as registry items. */
const libItems = [
  { name: "utils", file: "lib/cn.ts", target: "lib/utils.ts", dependencies: ["clsx", "tailwind-merge"] },
  { name: "slot", file: "lib/slot.tsx", target: "lib/slot.tsx", dependencies: ["radix-ui"] },
  { name: "icons", file: "lib/icons.tsx", target: "lib/icons.tsx", dependencies: [] },
  { name: "surface", file: "lib/surface.ts", target: "lib/surface.ts", dependencies: [] },
];

const known = new Set([...libItems.map((l) => l.name), ...components.map((c) => c.slug)]);
for (const meta of components) {
  for (const dep of meta.registryDependencies) {
    if (!known.has(dep)) throw new Error(`${meta.slug}: unknown registry dependency "${dep}"`);
  }
}

const manifest = {
  $schema: "https://kairos.miquelgomis.es/schema/manifest.json",
  name: "@kairos-ds/ui",
  version: pkg.version,
  components,
};

await mkdir(join(dist, "registry"), { recursive: true });
await writeFile(join(dist, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

const registryItems = [];
for (const lib of libItems) {
  const content = await readFile(join(root, "src", lib.file), "utf8");
  const item = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: lib.name,
    type: "registry:lib",
    dependencies: lib.dependencies,
    files: [{ path: lib.file, type: "registry:lib", target: lib.target, content }],
  };
  registryItems.push(item);
}
for (const meta of components) {
  const path = `components/${meta.slug}.tsx`;
  const content = await readFile(join(root, "src", path), "utf8");
  registryItems.push({
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: meta.slug,
    type: "registry:ui",
    title: meta.name,
    description: meta.summary,
    dependencies: meta.dependencies,
    registryDependencies: meta.registryDependencies,
    files: [{ path, type: "registry:ui", content }],
    meta: { kind: meta.kind },
  });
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

console.log(`manifest: ${components.length} components; registry: ${registryItems.length} items`);
