import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";

export interface RegistryFile {
  path: string;
  type: "registry:ui" | "registry:lib";
  target?: string;
  content: string;
}

export interface RegistryItem {
  name: string;
  type: "registry:ui" | "registry:lib";
  title?: string;
  description?: string;
  dependencies?: string[];
  registryDependencies?: string[];
  files: RegistryFile[];
  /** versions: the npm ranges the release was built with (since 0.4.5). */
  meta?: { kind?: string; versions?: Record<string, string> };
}

export interface RegistryIndex {
  name: string;
  items: Omit<RegistryItem, "files">[];
}

/** Read a registry JSON from a URL or a local directory (for offline use and tests). */
export async function fetchRegistry<T>(registry: string, name: string): Promise<T> {
  if (/^https?:\/\//.test(registry)) {
    const url = `${registry.replace(/\/$/, "")}/${name}.json`;
    let res: Response;
    try {
      res = await fetch(url);
    } catch (error) {
      // undici puts the reason in cause, sometimes with an empty message and only a code (ENOTFOUND).
      const cause = error instanceof Error ? (error.cause as (Error & { code?: string }) | undefined) : undefined;
      const reason =
        [cause?.code, cause?.message, error instanceof Error ? error.message : String(error)].find((r) => typeof r === "string" && r.trim()) ?? "network error";
      throw new Error(
        `Could not reach the Kairos registry at ${url} (${reason}). Check the connection and the "registry" URL in kairos.json, or point it at a local copy of the registry.`,
      );
    }
    if (!res.ok) throw new Error(res.status === 404 ? `"${name}" is not in the registry (${url}).` : `Could not fetch ${url}: HTTP ${res.status}`);
    return (await res.json()) as T;
  }
  const dir = isAbsolute(registry) ? registry : join(process.cwd(), registry);
  if (!existsSync(join(dir, "index.json"))) {
    throw new Error(
      `The registry "${registry}" is neither a URL (https://...) nor a folder with a Kairos registry (no ${join(dir, "index.json")}). Fix "registry" in kairos.json or --registry.`,
    );
  }
  try {
    return JSON.parse(await readFile(join(dir, `${name}.json`), "utf8")) as T;
  } catch {
    throw new Error(`"${name}" is not in the registry (${dir}).`);
  }
}

/** Resolve items and their registry dependencies, dependencies first, each once. */
export async function resolveItems(registry: string, names: string[]): Promise<RegistryItem[]> {
  const seen = new Map<string, RegistryItem>();
  const order: RegistryItem[] = [];
  async function visit(name: string, trail: string[]) {
    if (seen.has(name)) return;
    // Source files may import each other (rich-text-editor ↔ editor-toolbar); ES modules allow it,
    // so a cycle just means the item is already on its way in.
    if (trail.includes(name)) return;
    const item = await fetchRegistry<RegistryItem>(registry, name);
    // A shadcn-style dependency may be a URL to another item: its name is the file name.
    for (const dep of item.registryDependencies ?? []) await visit(/([\w-]+)\.json$/.exec(dep)?.[1] ?? dep, [...trail, name]);
    if (!seen.has(name)) {
      seen.set(name, item);
      order.push(item);
    }
  }
  for (const name of names) await visit(name, []);
  return order;
}
