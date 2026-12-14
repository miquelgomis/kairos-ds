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

export async function readConfig(cwd: string): Promise<KairosConfig | null> {
  return readJson<KairosConfig>(join(cwd, CONFIG_FILE));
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

export function findCss(cwd: string): string | null {
  for (const file of ["app/globals.css", "src/app/globals.css", "styles/globals.css", "src/styles/globals.css"]) {
    if (existsSync(join(cwd, file))) return file;
  }
  return null;
}
