import { existsSync, readdirSync, readFileSync, type Dirent } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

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
/** Why an alias can't be used in an import, or null. Aliases are import prefixes, not paths. */
export function aliasProblem(alias: string): string | null {
  if (!alias.trim()) return "is empty";
  if (/\s/.test(alias)) return "contains spaces";
  if (/^\.{1,2}(\/|$)|^\//.test(alias)) return "is a path; use the import alias from tsconfig paths";
  if (alias.split("/").includes("..")) return 'contains ".."';
  if (alias.endsWith("/")) return "ends with a slash";
  if (alias.includes("//")) return "contains an empty segment";
  if (/[\\*]/.test(alias)) return "contains a backslash or a wildcard; write the folder, e.g. @/components/ui";
  return null;
}

export const isRegistryUrl = (registry: string) => /^https?:\/\//.test(registry);

export async function readConfig(cwd: string): Promise<KairosConfig | null> {
  const file = join(cwd, CONFIG_FILE);
  if (!existsSync(file)) return null;
  const config = await readJsonFile<Partial<KairosConfig>>(file);
  const problems: string[] = [];
  if (typeof config !== "object" || config === null || Array.isArray(config)) problems.push("it must be an object");
  else {
    if (typeof config.registry !== "string") problems.push('"registry" must be a URL or a directory');
    if (typeof config.css !== "string") problems.push('"css" must be the path to your global CSS');
    else if (!config.css.trim() || config.css.split(/[\\/]/).includes("..")) problems.push('"css" must be a path inside the project, such as "src/app/globals.css"');
    if (typeof config.registry === "string" && !config.registry.trim()) problems.push('"registry" must not be empty');
    for (const key of ["components", "lib", "utils"] as const) {
      const alias = config.aliases?.[key];
      if (typeof alias !== "string") problems.push(`"aliases.${key}" must be an import alias such as "${DEFAULT_ALIASES[key]}"`);
      else if (aliasProblem(alias)) problems.push(`"aliases.${key}" ("${alias}") ${aliasProblem(alias)}, e.g. "${DEFAULT_ALIASES[key]}"`);
    }
    const known = new Set(["$schema", "registry", "css", "aliases"]);
    for (const key of Object.keys(config)) if (!known.has(key)) problems.push(`unknown key "${key}"`);
    for (const key of Object.keys(config.aliases ?? {})) if (!(key in DEFAULT_ALIASES)) problems.push(`unknown key "aliases.${key}"`);
  }
  if (problems.length) throw new Error(`${CONFIG_FILE} is not valid: ${problems.join("; ")}. Fix it, or recreate it with npx kairos-ds init --overwrite.`);
  const valid = config as KairosConfig;
  // A local registry folder is relative to kairos.json, wherever the command runs from.
  return isRegistryUrl(valid.registry) ? valid : { ...valid, registry: resolve(cwd, valid.registry) };
}

/**
 * The project's own import aliases, from tsconfig "paths": "~/*" → ~/components/ui, ~/lib, ~/lib/utils.
 * Prefers the alias that maps to src/ (or the root when there is no src/). Null when there is none.
 */
export function aliasesFromPaths(cwd: string, paths: Record<string, string[]>): KairosConfig["aliases"] | null {
  const base = existsSync(join(cwd, "src")) ? "src" : ".";
  const candidates = Object.entries(paths)
    .map(([pattern, targets]) => [pattern, targets[0] === undefined ? undefined : toPosix(targets[0])] as const)
    .filter((e): e is readonly [string, string] => e[0].endsWith("/*") && !!e[1]?.endsWith("/*"))
    .map(([pattern, target]) => ({ prefix: pattern.slice(0, -1), dir: resolve(cwd, target.slice(0, -2)) }));
  // "@/*" → ./src/* with the app still at the root is a valid alias too: files go where it points.
  const best =
    candidates.find((c) => c.dir === resolve(cwd, base)) ?? candidates.find((c) => c.dir === resolve(cwd)) ?? candidates.find((c) => c.dir === resolve(cwd, "src"));
  if (best) return { components: `${best.prefix}components/ui`, lib: `${best.prefix}lib`, utils: `${best.prefix}lib/utils` };
  // Per-folder aliases: "@components/*" → src/components, "@lib/*" → src/lib.
  const to = (dir: string) => candidates.find((c) => c.dir === resolve(cwd, base, dir) || c.dir === resolve(cwd, dir));
  // Or straight at the folders Kairos uses: "@ui/*" → src/components/ui, "@lib/*" → src/lib.
  const components = to("components");
  const ui = to("components/ui");
  const lib = to("lib");
  const componentsAlias = components ? `${components.prefix}ui` : ui ? ui.prefix.replace(/\/$/, "") : null;
  if (componentsAlias && lib) return { components: componentsAlias, lib: lib.prefix.replace(/\/$/, ""), utils: `${lib.prefix}utils` };
  return null;
}

/**
 * tsconfig "paths", e.g. { "@/*": ["./src/*"] }, following relative "extends" (a monorepo base
 * config). Targets come back relative to cwd, wherever the config that declares them lives.
 */
export async function readPaths(cwd: string): Promise<Record<string, string[]>> {
  type Config = { extends?: string | string[]; compilerOptions?: { paths?: Record<string, string[]>; baseUrl?: string } };
  const visit = async (file: string, depth: number): Promise<Record<string, string[]> | null> => {
    const json = await readJson<Config>(file);
    if (!json) return null;
    const dir = dirname(file);
    if (json.compilerOptions?.paths) {
      const base = resolve(dir, json.compilerOptions.baseUrl ?? ".");
      return Object.fromEntries(
        Object.entries(json.compilerOptions.paths).map(([k, targets]) => [
          k,
          targets.map((t) => {
            // Posix separators on every platform: path.relative gives "src\\*" on Windows, and the alias
            // checks (and tsconfig itself) read "./src/*".
            const rel = toPosix(relative(cwd, resolve(base, t))) || ".";
            return rel.startsWith(".") ? rel : `./${rel}`;
          }),
        ]),
      );
    }
    if (depth > 5) return null;
    for (const parent of [json.extends ?? []].flat()) {
      if (!parent.startsWith(".")) continue; // a package (@tsconfig/next) has no app paths
      const path = resolve(dir, parent.endsWith(".json") ? parent : `${parent}.json`);
      const found = await visit(path, depth + 1);
      if (found) return found;
    }
    return null;
  };
  for (const file of ["tsconfig.json", "jsconfig.json"]) {
    const found = await visit(join(cwd, file), 0);
    if (found) return found;
  }
  return {};
}

/** A path with forward slashes, as tsconfig writes them, whatever the platform's separator. */
export const toPosix = (path: string) => path.replace(/\\/g, "/");

/** Turn an import alias such as "@/components/ui" into a directory, using tsconfig paths. */
export function aliasToDir(cwd: string, alias: string, paths: Record<string, string[]>): string {
  // "@lib" is the folder of "@lib/*", as "@/lib" is a folder inside "@/*": compare with a trailing slash.
  const asDir = `${alias}/`;
  const patterns = Object.entries(paths)
    .map(([pattern, targets]) => ({ prefix: pattern.replace(/\*$/, ""), target: targets[0] === undefined ? undefined : toPosix(targets[0]).replace(/\*$/, "") }))
    .filter((p): p is { prefix: string; target: string } => p.target !== undefined && p.prefix.endsWith("/"))
    .sort((a, b) => b.prefix.length - a.prefix.length);
  const match = patterns.find((p) => asDir.startsWith(p.prefix));
  if (match) return resolve(cwd, match.target, asDir.slice(match.prefix.length));
  if (patterns.length) {
    throw new Error(
      `The alias "${alias}" in ${CONFIG_FILE} matches none of the tsconfig paths (${patterns.map((p) => `${p.prefix}*`).join(", ")}): imports written with it wouldn't resolve. Use one of them, e.g. "${patterns[0]!.prefix}components/ui".`,
    );
  }
  // No paths: "@/" or "~/" maps to src/ if it exists, else the project root.
  if (!/^[@~](\/|$)/.test(alias)) {
    throw new Error(`The alias "${alias}" in ${CONFIG_FILE} isn't an import alias and the project has no tsconfig paths: add "paths": { "@/*": ["./src/*"] } and use "@/...".`);
  }
  return resolve(cwd, existsSync(join(cwd, "src")) ? "src" : ".", alias.replace(/^[@~]\/?/, ""));
}

export type PackageManager = "pnpm" | "yarn" | "bun" | "npm";

export interface PackageManagerInfo {
  pm: PackageManager;
  /** The folder whose lockfile or workspace config decided it (cwd, or a monorepo root above it). */
  root: string;
  /** Extra arguments `add` needs here: yarn classic refuses to add to a workspace root without -W. */
  addArgs: string[];
  /** Why the choice may be wrong, e.g. two lockfiles. */
  warnings: string[];
}

const LOCKFILES: [string, PackageManager][] = [
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "yarn"],
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
  ["package-lock.json", "npm"],
  ["npm-shrinkwrap.json", "npm"],
];

function readPackageJson(dir: string): { packageManager?: string; workspaces?: unknown } | null {
  try {
    return JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as { packageManager?: string; workspaces?: unknown };
  } catch {
    return null;
  }
}

const pmName = (spec: string | undefined): PackageManager | null => {
  const name = spec?.split("@")[0];
  return name === "pnpm" || name === "yarn" || name === "bun" || name === "npm" ? name : null;
};

/**
 * Which package manager installs into this project. A monorepo app has no lockfile of its own, so
 * look up to the folder that has one (or pnpm-workspace.yaml, or package.json "workspaces"); then
 * the "packageManager" field (corepack); then the tool that ran us (pnpm dlx, yarn dlx, bunx); else npm.
 */
export function detectPackageManager(cwd: string, env: NodeJS.ProcessEnv = process.env): PackageManagerInfo {
  const warnings: string[] = [];
  let root: string | null = null;
  let declared: PackageManager | null = null;
  let declaredSpec: string | undefined;
  for (let dir = resolve(cwd); ; dir = dirname(dir)) {
    const pkg = readPackageJson(dir);
    if (!declared && pmName(pkg?.packageManager)) {
      declared = pmName(pkg?.packageManager);
      declaredSpec = pkg?.packageManager;
    }
    const marked =
      LOCKFILES.some(([file]) => existsSync(join(dir, file))) || existsSync(join(dir, "pnpm-workspace.yaml")) || (pkg !== null && pkg.workspaces !== undefined);
    if (marked && !root) root = dir;
    if (root && declared) break;
    // The repository's top is as far as a project goes: a lockfile in a parent folder belongs to something else.
    if (dirname(dir) === dir || existsSync(join(dir, ".git"))) break;
  }
  const base = root ?? resolve(cwd);
  const locked = [...new Set(LOCKFILES.filter(([file]) => existsSync(join(base, file))).map(([, pm]) => pm))];
  let pm: PackageManager;
  if (locked.length === 1) pm = locked[0]!;
  else if (locked.length > 1) {
    pm = declared && locked.includes(declared) ? declared : locked[0]!;
    warnings.push(
      `${relative(cwd, base) || "this folder"} has lockfiles for ${locked.join(" and ")}; using ${pm}${declared === pm ? ` (packageManager says so)` : ""}. Delete the ones you don't use.`,
    );
  } else if (existsSync(join(base, "pnpm-workspace.yaml"))) pm = "pnpm";
  else if (declared) pm = declared;
  else pm = pmName(env.npm_config_user_agent?.split("/")[0]) ?? "npm";

  // yarn 1 (classic) needs -W to add to the workspace root itself; berry and pnpm 10 don't.
  const addArgs: string[] = [];
  const here = readPackageJson(cwd);
  if (pm === "yarn" && here?.workspaces !== undefined && resolve(cwd) === base) {
    const lock = existsSync(join(base, "yarn.lock")) ? readFileSync(join(base, "yarn.lock"), "utf8").slice(0, 200) : "";
    const classic = /yarn lockfile v1/.test(lock) || /^yarn@1\./.test(declaredSpec ?? "") || (!lock && !declaredSpec);
    if (classic) addArgs.push("-W");
  }
  return { pm, root: base, addArgs, warnings };
}

/** CSS with its comments blanked out (same length and line breaks), so a mention in a comment isn't an import. */
export function cssWithoutComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, (c) => c.replace(/[^\n]/g, " "));
}

/**
 * The stylesheet's real @import rules (comments ignored), with offsets into the original text: where
 * each starts and where it ends (after its ";"). Reads @import "x", @import 'x', url("x"), url(x),
 * and a rule split over lines (@import\n  "tailwindcss";).
 */
export function cssImportRules(css: string): { spec: string; start: number; end: number }[] {
  const re = /@import\s+(?:url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s"']+))\s*\)|"([^"]*)"|'([^']*)')[^;{}]*;?/g;
  return [...cssWithoutComments(css).matchAll(re)].map((m) => ({
    spec: (m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5])!,
    start: m.index!,
    end: m.index! + m[0].length,
  }));
}

/** The specifiers of the stylesheet's real @import rules (comments ignored), or whether one matches. */
export function cssImports(css: string): string[];
export function cssImports(css: string, match: RegExp): boolean;
export function cssImports(css: string, match?: RegExp): string[] | boolean {
  const specs = cssImportRules(css).map((r) => r.spec);
  return match ? specs.some((s) => match.test(s)) : specs;
}

/** Tailwind v4 itself, or its official partial imports (theme, preflight, utilities). */
export const TAILWIND_IMPORT = /^tailwindcss(?:\/(?:index|theme|preflight|utilities)(?:\.css)?)?$/;

/** Where the global CSS lives by default: src/app when the app uses src/. */
export function defaultCss(cwd: string): string {
  return existsSync(join(cwd, "src", "app")) || existsSync(join(cwd, "src")) ? "src/app/globals.css" : "app/globals.css";
}

/**
 * The global CSS: a usual place first, else the first stylesheet that imports Tailwind in the app's
 * folders (src/styles/index.css, app/(site)/global.css...). A bounded walk: node_modules and dot
 * folders are skipped and it stops a few levels down.
 */
export function findCss(cwd: string): string | null {
  for (const file of ["app/globals.css", "src/app/globals.css", "styles/globals.css", "src/styles/globals.css"]) {
    if (existsSync(join(cwd, file))) return file;
  }
  const found: string[] = [];
  const walk = (dir: string, depth: number) => {
    let entries: Dirent[];
    try {
      entries = readdirSync(join(cwd, dir), { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (depth < 4 && !entry.name.startsWith(".") && entry.name !== "node_modules" && entry.name !== "public") walk(rel, depth + 1);
      } else if (entry.name.endsWith(".css")) {
        try {
          if (cssImports(readFileSync(join(cwd, rel), "utf8"), TAILWIND_IMPORT)) found.push(rel);
        } catch {
          // unreadable: not ours
        }
      }
    }
  };
  for (const dir of ["app", "src", "styles"]) walk(dir, 1);
  return found[0] ?? null;
}
