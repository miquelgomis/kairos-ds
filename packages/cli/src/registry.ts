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

/** How long one registry file may take: a server that accepts the connection and never answers must not hang the CLI. */
export const REGISTRY_TIMEOUT_MS = 15_000;

/** Read a registry JSON from a URL or a local directory (for offline use and tests). */
export async function fetchRegistry<T>(registry: string, name: string, timeoutMs = REGISTRY_TIMEOUT_MS): Promise<T> {
  if (/^https?:\/\//.test(registry)) {
    const url = `${registry.replace(/\/$/, "")}/${name}.json`;
    let res: Response;
    let text: string;
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      text = res.ok ? await res.text() : "";
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new Error(`The Kairos registry at ${url} didn't answer in ${timeoutMs / 1000} s. Check the connection and the "registry" URL in kairos.json, or try again.`);
      }
      // undici puts the reason in cause, sometimes with an empty message and only a code (ENOTFOUND).
      const cause = error instanceof Error ? (error.cause as (Error & { code?: string }) | undefined) : undefined;
      const reason =
        [cause?.code, cause?.message, error instanceof Error ? error.message : String(error)].find((r) => typeof r === "string" && r.trim()) ?? "network error";
      throw new Error(
        `Could not reach the Kairos registry at ${url} (${reason}). Check the connection and the "registry" URL in kairos.json, or point it at a local copy of the registry.`,
      );
    }
    if (!res.ok) throw new Error(res.status === 404 ? `"${name}" is not in the registry (${url}).` : `Could not fetch ${url}: HTTP ${res.status}`);
    try {
      return JSON.parse(text) as T;
    } catch {
      const html = /^\s*</.test(text) ? " (it sent a web page, not JSON)" : "";
      throw new Error(`${url} is not a Kairos registry file${html}. Check the "registry" URL in kairos.json: it should end in /r, e.g. ${"https://kairos.miquelgomis.es/r"}.`);
    }
  }
  const dir = isAbsolute(registry) ? registry : join(process.cwd(), registry);
  if (!existsSync(join(dir, "index.json"))) {
    throw new Error(
      `The registry "${registry}" is neither a URL (https://...) nor a folder with a Kairos registry (no ${join(dir, "index.json")}). Fix "registry" in kairos.json or --registry.`,
    );
  }
  let text: string;
  try {
    text = await readFile(join(dir, `${name}.json`), "utf8");
  } catch {
    throw new Error(`"${name}" is not in the registry (${dir}).`);
  }
  try {
    return JSON.parse(text) as T;
  } catch (error) {
    throw new Error(`${join(dir, `${name}.json`)} is not valid JSON (${error instanceof Error ? error.message : String(error)}).`);
  }
}

const where = (registry: string, name: string) => (/^https?:\/\//.test(registry) ? `${registry.replace(/\/$/, "")}/${name}.json` : join(registry, `${name}.json`));
const isStringList = (v: unknown) => v === undefined || (Array.isArray(v) && v.every((x) => typeof x === "string"));

/** A registry item, checked: the fields the CLI reads, said plainly when one is missing. */
export function checkItem(raw: unknown, registry: string, name: string): RegistryItem {
  const problem = (() => {
    const item = raw as Partial<RegistryItem> | null;
    if (!item || typeof item !== "object" || Array.isArray(item)) return "it isn't an object";
    if (typeof item.name !== "string" || !item.name) return 'it has no "name"';
    if (!Array.isArray(item.files)) return 'it has no "files" list';
    const bad = item.files.findIndex(
      (f: Partial<RegistryFile> | null) =>
        !f || typeof f !== "object" || typeof f.path !== "string" || typeof f.content !== "string" || (f.type !== "registry:ui" && f.type !== "registry:lib") || (f.target !== undefined && typeof f.target !== "string"),
    );
    if (bad >= 0) return `file ${bad + 1} needs a "path", "content" and a "type" of registry:ui or registry:lib`;
    if (!isStringList(item.dependencies)) return '"dependencies" must be a list of package names';
    if (!isStringList(item.registryDependencies)) return '"registryDependencies" must be a list of item names';
    return null;
  })();
  if (problem) throw new Error(`The registry item "${name}" (${where(registry, name)}) is not a Kairos registry item: ${problem}. Check the "registry" in kairos.json.`);
  return raw as RegistryItem;
}

/** The registry index, checked like an item. */
export async function fetchIndex(registry: string): Promise<RegistryIndex> {
  const raw = await fetchRegistry<Partial<RegistryIndex> | null>(registry, "index");
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.items) || !raw.items.every((i) => i && typeof i === "object" && typeof i.name === "string")) {
    throw new Error(`${where(registry, "index")} is not a Kairos registry index (no "items" list with names). Check the "registry" in kairos.json.`);
  }
  return raw as RegistryIndex;
}

/** Run at most `n` of the tasks at once. */
function limiter(n: number) {
  let active = 0;
  const queue: (() => void)[] = [];
  const next = () => {
    if (active >= n) return;
    const run = queue.shift();
    if (!run) return;
    active++;
    run();
  };
  return <T>(task: () => Promise<T>) =>
    new Promise<T>((resolve, reject) => {
      queue.push(() => {
        task()
          .then(resolve, reject)
          .finally(() => {
            active--;
            next();
          });
      });
      next();
    });
}

/** How many registry files are fetched at once. */
export const REGISTRY_CONCURRENCY = 8;

/** A shadcn-style dependency may be a URL to another item: its name is the file name. */
const depName = (dep: string) => /([\w-]+)\.json$/.exec(dep)?.[1] ?? dep;

/** Resolve items and their registry dependencies, dependencies first, each once. Fetched a few at a time. */
export async function resolveItems(registry: string, names: string[]): Promise<RegistryItem[]> {
  const limit = limiter(REGISTRY_CONCURRENCY);
  const loading = new Map<string, Promise<RegistryItem>>();
  const load = (name: string) => {
    if (loading.has(name)) return;
    const item = limit(() => fetchRegistry<unknown>(registry, name)).then((raw) => checkItem(raw, registry, name));
    loading.set(name, item);
    // Each item's dependencies start loading as soon as it arrives.
    item.then((i) => i.registryDependencies?.forEach((dep) => load(depName(dep)))).catch(() => undefined);
  };
  names.forEach(load);
  const fetched = new Map<string, RegistryItem>();
  // Wait until no new dependency turned up: each round may start more loads.
  for (let size = -1; size !== loading.size; ) {
    size = loading.size;
    const all = [...loading];
    const items = await Promise.all(all.map(([, p]) => p));
    all.forEach(([name], i) => fetched.set(name, items[i]!));
    // Let the dependency loads that the last items started register before counting again.
    await Promise.resolve();
  }

  const seen = new Set<string>();
  const order: RegistryItem[] = [];
  function visit(name: string, trail: string[]) {
    if (seen.has(name)) return;
    // Source files may import each other (rich-text-editor ↔ editor-toolbar); ES modules allow it,
    // so a cycle just means the item is already on its way in.
    if (trail.includes(name)) return;
    const item = fetched.get(name)!;
    for (const dep of item.registryDependencies ?? []) visit(depName(dep), [...trail, name]);
    if (!seen.has(name)) {
      seen.add(name);
      order.push(item);
    }
  }
  for (const name of names) visit(name, []);
  return order;
}
