/**
 * Remove compiled files whose source no longer exists. The build overwrites
 * dist in place instead of deleting it first, so dev servers that watch dist
 * (Tailwind's @source, Turbopack) never see it empty mid-build.
 */
import { existsSync } from "node:fs";
import { readdir, rm } from "node:fs/promises";
import { join, relative } from "node:path";

const root = join(import.meta.dirname, "..");
const dist = join(root, "dist");

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(entries.map((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])));
  return files.flat();
}

let removed = 0;
for (const file of existsSync(dist) ? await walk(dist) : []) {
  const rel = relative(dist, file);
  if (rel.startsWith("registry/") || rel === "manifest.json") continue;
  const stem = rel.replace(/\.d\.ts(\.map)?$|\.js(\.map)?$/, "");
  if (stem === rel) continue;
  if (!existsSync(join(root, "src", `${stem}.ts`)) && !existsSync(join(root, "src", `${stem}.tsx`))) {
    await rm(file);
    removed++;
  }
}
if (removed) console.log(`pruned ${removed} stale files from dist`);
