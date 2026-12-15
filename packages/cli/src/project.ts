import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

export interface KairosConfig {
  $schema?: string;
  registry: string;
  css: string;
  aliases: { components: string; lib: string; utils: string };
}

export const CONFIG_FILE = "kairos.json";
export const DEFAULT_REGISTRY = "https://kairos.miquelgomis.es/r";
export const DEFAULT_ALIASES = { components: "@/components/ui", lib: "@/lib", utils: "@/lib/utils" } as const;

/** Strip comments and trailing commas so tsconfig.json can be parsed. */
export function parseJsonc(text: string): unknown {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (inString) {
      out += ch;
      if (ch === "\\") out += text[++i] ?? "";
      else if (ch === '"') inString = false;
    } else if (ch === '"') {
      inString = true;
      out += ch;
    } else if (ch === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      out += "\n";
    } else if (ch === "/" && text[i + 1] === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i++;
      i++;
    } else out += ch;
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}

export async function readJson<T>(path: string): Promise<T | null> {
  try {
    return parseJsonc(await readFile(path, "utf8")) as T;
  } catch {
    return null;
  }
}

/** A JSON file: missing (null), or parsed. Malformed JSON throws with the file named, never reads as missing. */
export async function readJsonFile<T>(path: string): Promise<T | null> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch {
    return null;
  }
  try {
    return parseJsonc(text) as T;
  } catch (error) {
    throw new Error(`${path} is not valid JSON (${error instanceof Error ? error.message : String(error)}). Fix it and run again.`);
  }
}

/** kairos.json, checked: null when there is none, an error naming the field when it is malformed. */
export async function readConfig(cwd: string): Promise<KairosConfig | null> {
  const config = await readJsonFile<Partial<KairosConfig>>(join(cwd, CONFIG_FILE));
  if (config === null) return null;
  const problems: string[] = [];
  if (typeof config !== "object" || Array.isArray(config)) problems.push("it must be an object");
  else {
    if (typeof config.registry !== "string") problems.push('"registry" must be a URL or a directory');
    if (typeof config.css !== "string") problems.push('"css" must be the path to your global CSS');
    for (const key of ["components", "lib", "utils"] as const) {
      if (typeof config.aliases?.[key] !== "string") problems.push(`"aliases.${key}" must be an import alias such as "${DEFAULT_ALIASES[key]}"`);
    }
  }
  if (problems.length) throw new Error(`${CONFIG_FILE} is not valid: ${problems.join("; ")}. Fix it, or recreate it with npx kairos-ds init --overwrite.`);
  return config as KairosConfig;
}

/**
 * The project's own import aliases, from tsconfig "paths": "~/*" → ~/components/ui, ~/lib, ~/lib/utils.
 * Prefers the alias that maps to src/ (or the root when there is no src/). Null when there is none.
 */
export function aliasesFromPaths(cwd: string, paths: Record<string, string[]>): KairosConfig["aliases"] | null {
  const base = existsSync(join(cwd, "src")) ? "src" : ".";
  const candidates = Object.entries(paths)
    .filter(([pattern, targets]) => pattern.endsWith("/*") && targets[0]?.endsWith("/*"))
    .map(([pattern, targets]) => ({ prefix: pattern.slice(0, -1), dir: resolve(cwd, targets[0]!.slice(0, -2)) }));
  const best = candidates.find((c) => c.dir === resolve(cwd, base)) ?? candidates.find((c) => c.dir === resolve(cwd));
  if (!best) return null;
  return { components: `${best.prefix}components/ui`, lib: `${best.prefix}lib`, utils: `${best.prefix}lib/utils` };
}

/** tsconfig "paths", e.g. { "@/*": ["./src/*"] }. */
export async function readPaths(cwd: string): Promise<Record<string, string[]>> {
  for (const file of ["tsconfig.json", "jsconfig.json"]) {
    const json = await readJson<{ compilerOptions?: { paths?: Record<string, string[]>; baseUrl?: string } }>(join(cwd, file));
    if (json?.compilerOptions?.paths) return json.compilerOptions.paths;
  }
  return {};
}

/** Turn an import alias such as "@/components/ui" into a directory, using tsconfig paths. */
export function aliasToDir(cwd: string, alias: string, paths: Record<string, string[]>): string {
  for (const [pattern, targets] of Object.entries(paths)) {
    const prefix = pattern.replace(/\*$/, "");
    const target = targets[0]?.replace(/\*$/, "");
    if (target !== undefined && alias.startsWith(prefix)) return resolve(cwd, target, alias.slice(prefix.length));
  }
  // No paths: assume "@/" maps to src/ if it exists, else the project root.
  const rest = alias.replace(/^[@~]\//, "");
  return resolve(cwd, existsSync(join(cwd, "src")) ? "src" : ".", rest);
}

export function detectPackageManager(cwd: string): "pnpm" | "yarn" | "bun" | "npm" {
  if (existsSync(join(cwd, "pnpm-lock.yaml"))) return "pnpm";
  if (existsSync(join(cwd, "yarn.lock"))) return "yarn";
  if (existsSync(join(cwd, "bun.lock")) || existsSync(join(cwd, "bun.lockb"))) return "bun";
  return "npm";
}

/** Where the global CSS lives by default: src/app when the app uses src/. */
export function defaultCss(cwd: string): string {
  return existsSync(join(cwd, "src", "app")) || existsSync(join(cwd, "src")) ? "src/app/globals.css" : "app/globals.css";
}

export function findCss(cwd: string): string | null {
  for (const file of ["app/globals.css", "src/app/globals.css", "styles/globals.css", "src/styles/globals.css"]) {
    if (existsSync(join(cwd, file))) return file;
  }
  return null;
}
