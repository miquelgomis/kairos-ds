import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

// Resolved from the app root: bundlers rewrite require.resolve into module ids.
const registryDir = join(process.cwd(), "node_modules/@kairos-ds/ui/dist/registry");

export async function registryFiles(dir?: "shadcn"): Promise<string[]> {
  return (await readdir(dir ? join(registryDir, dir) : registryDir)).filter((f) => f.endsWith(".json"));
}

/** dir "shadcn": the copy for the shadcn CLI, whose dependencies are absolute URLs. */
export async function readRegistryFile(name: string, dir?: "shadcn"): Promise<string | null> {
  if (!/^[\w-]+\.json$/.test(name)) return null;
  try {
    return await readFile(`${registryDir}${dir ? `/${dir}` : ""}/${name}`, "utf8");
  } catch {
    return null;
  }
}
