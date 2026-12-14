import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

// Resolved from the app root: bundlers rewrite require.resolve into module ids.
const registryDir = join(process.cwd(), "node_modules/@kairos-ds/ui/dist/registry");

export async function registryFiles(): Promise<string[]> {
  return (await readdir(registryDir)).filter((f) => f.endsWith(".json"));
}

export async function readRegistryFile(name: string): Promise<string | null> {
  if (!/^[\w-]+\.json$/.test(name)) return null;
  try {
    return await readFile(`${registryDir}/${name}`, "utf8");
  } catch {
    return null;
  }
}
