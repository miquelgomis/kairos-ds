import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";
import {
  CONFIG_FILE,
  DEFAULT_ALIASES,
  DEFAULT_REGISTRY,
  aliasesFromPaths,
  aliasToDir,
  cssWithoutComments,
  cssImports,
  defaultCss,
  detectPackageManager,
  findCss,
  isRegistryUrl,
  readConfig,
  readJsonFile,
  readPaths,
  TAILWIND_IMPORT,
  cssImportRules,
  type KairosConfig,
  type PackageManagerInfo,
} from "./project.ts";
import { bundledManifest, searchComponents, type Manifest, type ManifestComponent } from "./mcp-data.ts";
import { removeStarterCss } from "./starter-css.ts";
import { jsxElements } from "./validate.ts";
import { fetchIndex, resolveItems, type RegistryFile, type RegistryIndex, type RegistryItem } from "./registry.ts";

export interface Options {
  cwd: string;
  registry?: string;
  overwrite: boolean;
  dryRun: boolean;
  install: boolean;
  log: (line: string) => void;
}

/** A change's line: done, or in a dry run what would be done (a ✓ there reads as written). */
export const did = (options: Pick<Options, "dryRun">, done: string, would: string) => (options.dryRun ? `→ would ${would}` : `✓ ${done}`);

const TOKENS_IMPORT = '@import "@kairos-ds/tokens/theme.css";';

/** Rewrite registry imports (@/components/ui, @/lib) to the project's aliases. */
export function rewriteImports(source: string, aliases: KairosConfig["aliases"]): string {
  return source
    .replace(/(["'])@\/lib\/utils\1/g, `$1${aliases.utils}$1`)
    .replace(/(["'])@\/components\/ui\//g, `$1${aliases.components}/`)
    .replace(/(["'])@\/lib\//g, `$1${aliases.lib}/`);
}

/**
 * The package manager this project installs with, checked before anything is written: a run that
 * copies files and then can't install leaves a half-set-up project.
 */
export function packageManager(options: Options): PackageManagerInfo {
  const info = detectPackageManager(options.cwd);
  for (const warning of info.warnings) options.log(`! ${warning}`);
  if (options.install && !options.dryRun) {
    const probe = spawnSync(info.pm, ["--version"], { cwd: options.cwd, stdio: "ignore", shell: process.platform === "win32" });
    if (probe.error || probe.status !== 0) {
      throw new Error(
        `${info.pm} not found${info.root !== options.cwd ? ` (this project installs with it: ${relative(options.cwd, info.root) || "."})` : ""}. ` +
          (info.pm === "npm" ? "Install Node.js with npm" : `Enable it with corepack enable, or install ${info.pm}`) +
          ", or run again with --no-install and install the packages yourself.",
      );
    }
  }
  return info;
}

function install(info: PackageManagerInfo, packages: string[], options: Options, dev = false) {
  if (packages.length === 0) return;
  const { pm } = info;
  const args = [pm === "npm" ? "install" : "add", ...(dev ? [pm === "npm" ? "--save-dev" : "-D"] : []), ...info.addArgs, ...packages];
  const command = `${pm} ${args.map((a) => (/[\s^<>|&]/.test(a) ? `"${a}"` : a)).join(" ")}`;
  options.log(`  ${command}`);
  if (options.dryRun || !options.install) return;
  const result = spawnSync(pm, args, { cwd: options.cwd, stdio: "inherit", shell: process.platform === "win32" });
  if (result.error) throw new Error(`${pm} couldn't start (${result.error.message}). Install manually: ${command}`);
  if (result.status !== 0) throw new Error(`${pm} exited with ${result.status ?? result.signal}. Install manually: ${command}`);
}

async function write(path: string, content: string, options: Options): Promise<"written" | "skipped" | "unchanged"> {
  if (existsSync(path)) {
    const current = await readFile(path, "utf8");
    if (current === content) return "unchanged";
    if (!options.overwrite) return "skipped";
  }
  if (!options.dryRun) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
  }
  return "written";
}

export async function init(options: Options): Promise<void> {
  const { cwd, log } = options;
  // Check everything before writing anything: a half-set-up project is worse than a clear error.
  const pkg = await readJsonFile<{ dependencies?: Record<string, string>; devDependencies?: Record<string, string> }>(join(cwd, "package.json"));
  if (!pkg) throw new Error(`No package.json in ${cwd}. Run this in your Next.js app.`);
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (!deps.next) log("! next is not a dependency. Kairos targets Next.js; continuing anyway.");
  if (!deps.tailwindcss) throw new Error("Kairos needs Tailwind CSS v4 and tailwindcss is not installed. See https://tailwindcss.com/docs/installation/framework-guides/nextjs");
  if (/^[\^~>=]*[0-3]\./.test(deps.tailwindcss)) throw new Error(`Kairos needs Tailwind CSS v4; this project has ${deps.tailwindcss}. Upgrade first: npx @tailwindcss/upgrade`);

  // A kairos.json from before names the CSS: use it, or stop if it points nowhere.
  const configured = (await readConfig(cwd).catch(() => null))?.css;
  if (configured && !existsSync(resolve(cwd, configured))) {
    throw new Error(`${CONFIG_FILE} points "css" at ${configured}, which doesn't exist. Fix the path (e.g. src/app/globals.css) and run again.`);
  }
  const css = configured ?? findCss(cwd);
  // kairos.json must not point at a file that isn't there: theme and the docs would follow it nowhere.
  if (!css) {
    throw new Error(
      `No global CSS that imports Tailwind (looked in app/, src/ and styles/). Create ${defaultCss(cwd)} with @import "tailwindcss"; ` +
        `and import it from your root layout, then run again.`,
    );
  }
  let cssSource: string | null = null;
  if (css) {
    cssSource = await readFile(resolve(cwd, css), "utf8");
    // Real rules only: a mention in a comment imports nothing.
    if (/^\s*@tailwind\s/m.test(cssWithoutComments(cssSource))) throw new Error(`${css} uses Tailwind v3 @tailwind directives. Replace them with @import "tailwindcss"; and run again.`);
    if (!cssImports(cssSource, TAILWIND_IMPORT)) throw new Error(`${css} doesn't import Tailwind. Add @import "tailwindcss"; at the top and run again.`);
  }

  const existing = await readConfig(cwd).catch((error: unknown) => {
    if (options.overwrite) return null;
    throw error;
  });
  const paths = await readPaths(cwd);
  const aliases = existing?.aliases ?? aliasesFromPaths(cwd, paths);
  if (!aliases) {
    const dir = existsSync(join(cwd, "src")) ? "./src/*" : "./*";
    throw new Error(`No import alias in tsconfig.json, and Kairos components import through one. Add it and run again:\n  "compilerOptions": { "paths": { "@/*": ["${dir}"] } }`);
  }
  // A local --registry is typed relative to where the command runs; kairos.json keeps it relative to itself.
  const savedRegistry =
    options.registry === undefined ? DEFAULT_REGISTRY
    : isRegistryUrl(options.registry) ? options.registry
    : relative(resolve(cwd), resolve(options.registry)) || ".";
  const config: KairosConfig = existing ?? {
    $schema: "https://kairos.miquelgomis.es/schema/kairos.json",
    registry: savedRegistry,
    css: css ?? defaultCss(cwd),
    aliases,
  };
  // An existing kairos.json with another --registry: --overwrite saves it; otherwise say which one stays.
  const registryChanged = existing && options.registry !== undefined && resolveRegistry(cwd, options.registry) !== resolveRegistry(cwd, existing.registry);

  const pm = packageManager(options);
  // Fetch what init copies before writing anything: offline, nothing is left half-written.
  const utils = await resolveItems(options.registry ?? (existing ? existing.registry : DEFAULT_REGISTRY), ["utils"]);
  // Where each file goes, checked now: an alias that leads nowhere stops the run before any write.
  for (const item of utils) for (const file of item.files) fileTarget(cwd, config, paths, file);
  // Install before writing: if the install fails, the project isn't left importing packages it doesn't have.
  const planned = itemDependencies(utils, log);
  const tokens = planned.versions.get("@kairos-ds/tokens");
  install(pm, [tokens ? `@kairos-ds/tokens@${tokens}` : "@kairos-ds/tokens", ...planned.dependencies], options);

  if (existing && registryChanged && options.overwrite) {
    const raw = (await readJsonFile<Record<string, unknown>>(join(cwd, CONFIG_FILE))) ?? {};
    if (!options.dryRun) await writeFile(join(cwd, CONFIG_FILE), `${JSON.stringify({ ...raw, registry: savedRegistry }, null, 2)}\n`);
    log(did(options, `updated ${CONFIG_FILE}`, `update ${CONFIG_FILE}`) + ` (registry ${savedRegistry})`);
  } else if (existing) {
    log(`✓ ${CONFIG_FILE} already exists (aliases ${existing.aliases.components}, ${existing.aliases.lib})`);
    if (registryChanged) log(`! ${CONFIG_FILE} keeps its registry (${existing.registry}); --registry was used for this run only. Pass --overwrite to save it.`);
  } else {
    if (!options.dryRun) await writeFile(join(cwd, CONFIG_FILE), `${JSON.stringify(config, null, 2)}\n`);
    log(did(options, `wrote ${CONFIG_FILE}`, `write ${CONFIG_FILE}`) + ` (aliases ${aliases.components}, ${aliases.lib})`);
  }

  if (css && cssSource !== null) {
    let next = cssSource;
    if (cssImports(next, /^@kairos-ds\//)) {
      log(`✓ ${css} already imports Kairos`);
    } else {
      // After the last Tailwind import (comments ignored, a rule over several lines read whole), so
      // never above @charset or Tailwind itself.
      const tw = cssImportRules(next).filter((r) => TAILWIND_IMPORT.test(r.spec)).at(-1)!;
      const eol = next.indexOf("\n", tw.end);
      next = eol < 0 ? `${next}\n${TOKENS_IMPORT}\n` : `${next.slice(0, eol)}\n${TOKENS_IMPORT}${next.slice(eol)}`;
      log(did(options, `added the Kairos theme to ${css}`, `add the Kairos theme to ${css}`));
    }
    const cleaned = removeStarterCss(next);
    if (cleaned.removed.length) {
      next = cleaned.css;
      log(did(options, "removed", "remove") + ` create-next-app's ${cleaned.removed.join(", ")} from ${css}: they overrode the Kairos colours and font`);
    }
    for (const line of cleaned.conflicts) log(`! ${css}:${line} redefines a colour or font Kairos sets; remove it, or Kairos's background and type won't apply`);
    if (next !== cssSource && !options.dryRun) await writeFile(resolve(cwd, css), next);
  } else {
    log(`! No global CSS found at ${config.css}. Create it with @import "tailwindcss"; then ${TOKENS_IMPORT}`);
  }

  await writeItems(utils, options, config);
  log("");
  log("Next: load the fonts and providers (https://kairos.miquelgomis.es/docs/installation#layout),");
  log("then add components: npx kairos-ds add approval");
}

/** A registry as a comparable location: a URL without its trailing slash, or an absolute folder. */
const resolveRegistry = (cwd: string, registry: string) => (isRegistryUrl(registry) ? registry.replace(/\/+$/, "") : resolve(cwd, registry));

const NPM_NAME = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/;

/** npm ranges we pass on as they are: ^1.2.3, ~1.2, >=1, 1.x. */
const RANGE = /^[\^~>=<]*\d[\w.+-]*(?:\s*[<>=]+\s*\d[\w.+-]*)*$/;

/** The npm packages a set of registry items needs, with the ranges the release was built with. */
function itemDependencies(items: RegistryItem[], log: (line: string) => void) {
  const versions = new Map<string, string>();
  const dependencies = new Map<string, string | undefined>();
  for (const item of items) {
    for (const dep of item.dependencies ?? []) {
      // A malformed name would make the whole install fail with a cryptic 404.
      if (!NPM_NAME.test(dep)) {
        log(`! ${item.name}: skipped invalid dependency ${JSON.stringify(dep.slice(0, 40))}`);
        continue;
      }
      // The range the release was tested with, when the registry says (a bare name installs whatever is latest).
      const range = item.meta?.versions?.[dep];
      dependencies.set(dep, typeof range === "string" && RANGE.test(range) ? range : dependencies.get(dep));
    }
    for (const [dep, range] of Object.entries(item.meta?.versions ?? {})) {
      if (!dependencies.has(dep) && NPM_NAME.test(dep) && typeof range === "string" && RANGE.test(range)) versions.set(dep, range);
    }
  }
  // react-dom is a peer every Next app has, so the registry doesn't list it: look at the code.
  const importsReactDom = items.some((i) => i.files.some((f) => /from ["']react-dom["']/.test(f.content)));
  return { importsReactDom, dependencies: [...dependencies].map(([dep, range]) => (range ? `${dep}@${range}` : dep)), versions };
}

/** Copy the items' files into the project under its aliases. */
async function writeItems(items: RegistryItem[], options: Options, config: KairosConfig) {
  const { cwd, log } = options;
  const paths = await readPaths(cwd);
  for (const item of items) {
    for (const file of item.files) {
      const path = fileTarget(cwd, config, paths, file);
      const status = await write(path, rewriteImports(file.content, config.aliases), options);
      const rel = relative(cwd, path);
      if (status === "written") log(did(options, rel, `write ${rel}`));
      else if (status === "unchanged") log(`· ${rel} (up to date)`);
      else log(`– ${rel} exists and differs; kept yours (use --overwrite, or see: npx kairos-ds diff ${item.name})`);
    }
  }
}

/** The import path a copied file is reached by under the project's aliases (@/components/ui/button). */
function importPathOf(file: RegistryFile, aliases: KairosConfig["aliases"]): string {
  if (file.type === "registry:ui") return `${aliases.components}/${basename(file.path).replace(/\.[jt]sx?$/, "")}`;
  if (file.target === "lib/utils.ts") return aliases.utils;
  return `${aliases.lib}/${(file.target ?? file.path).replace(/^lib\//, "").replace(/\.[jt]sx?$/, "")}`;
}

/** The names a module exports, values and types; null when it re-exports a whole module (can't tell without reading it). */
export function moduleExports(source: string): Set<string> | null {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  if (/^\s*export\s+\*\s+from\b/m.test(code)) return null;
  const out = new Set<string>();
  for (const m of code.matchAll(/^\s*export\s+(?:declare\s+)?(?:default\s+)?(?:async\s+)?(?:abstract\s+)?(?:function\*?|const|let|var|class|interface|type|enum|namespace)\s+([\w$]+)/gm)) out.add(m[1]!);
  for (const m of code.matchAll(/^\s*export\s+(?:type\s+)?\{([^}]*)\}/gm)) {
    for (const raw of m[1]!.split(",")) {
      const name = raw.trim().replace(/^type\s+/, "").split(/\s+as\s+/).pop()!.trim();
      if (name) out.add(name);
    }
  }
  return out;
}

/** The names a source imports (or re-exports) from each module specifier. */
function namedImports(source: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const m of source.matchAll(/\b(?:import|export)\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    const names = m[1]!
      .split(",")
      .map((raw) => raw.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]!.trim())
      .filter(Boolean);
    out.set(m[2]!, [...(out.get(m[2]!) ?? []), ...names]);
  }
  return out;
}

/**
 * Before anything is written: a file add keeps (it exists, differs and there is no --overwrite) must
 * export every name the copied files import from it. shadcn's button.tsx has no ButtonProps, so
 * approval.tsx would not compile next to it: stop and say so instead of leaving a broken project.
 */
async function checkKeptFiles(items: RegistryItem[], options: Options, config: KairosConfig) {
  if (options.overwrite) return;
  const { cwd } = options;
  const paths = await readPaths(cwd);
  const planned = items.flatMap((item) =>
    item.files.map((file) => ({ item: item.name, path: fileTarget(cwd, config, paths, file), content: rewriteImports(file.content, config.aliases), spec: importPathOf(file, config.aliases) })),
  );
  const kept = new Map<string, { item: string; path: string; exports: Set<string> | null; source: string; kairos: string }>();
  for (const p of planned) {
    if (!existsSync(p.path)) continue;
    const current = await readFile(p.path, "utf8");
    if (current !== p.content) kept.set(p.spec, { item: p.item, path: p.path, exports: moduleExports(current), source: current, kairos: p.content });
  }
  if (kept.size === 0) return;
  const problems: string[] = [];
  const clashing = new Set<string>();
  for (const p of planned) {
    if (kept.has(p.spec)) continue;
    for (const [spec, names] of namedImports(p.content)) {
      const own = kept.get(spec);
      if (!own?.exports) continue;
      const missing = [...new Set(names.filter((n) => !own.exports!.has(n)))];
      if (missing.length) {
        clashing.add(own.item);
        problems.push(`${relative(cwd, own.path)} doesn't export ${missing.join(", ")}, which ${relative(cwd, p.path)} imports from it`);
        continue;
      }
      // The names are there, but the API may differ: shadcn's Button has no variant="primary".
      const misfits = propMisfits(p.content, spec, own.source, own.kairos);
      if (!misfits.length) continue;
      clashing.add(own.item);
      problems.push(`${relative(cwd, own.path)} has another API: ${relative(cwd, p.path)} uses ${misfits.join(", ")}, which it doesn't accept`);
    }
  }
  if (problems.length === 0) return;
  throw new Error(
    [
      "These files of yours would be kept, but the Kairos copies need names or props they don't have:",
      ...problems.map((line) => `  ${line}`),
      `Nothing was written. Run again with --overwrite to replace them with Kairos's versions (it replaces every file that differs; see the changes first: npx kairos-ds diff ${[...clashing].join(" ")}), ` +
        `or point "aliases.components" in ${CONFIG_FILE} at another folder (e.g. @/components/kairos) so Kairos's copies live apart from yours.`,
    ].join("\n"),
  );
}

/** `value` written as an object key (`primary: "..."`, `"primary": ...`): how cva and lookup maps list a variant. */
const isKey = (source: string, value: string) => new RegExp(`(?:^|[\\s{,])(["']?)${value.replace(/[$]/g, "\\$&")}\\1\\s*:`, "m").test(source);
/** A prop declared in a props type (`pending?: boolean`) or destructured from props. */
const declaresProp = (source: string, prop: string) => new RegExp(`(?:^|[\\s{,(])${prop}\\??\\s*:|[{,]\\s*${prop}\\s*(?:[,}=])`, "m").test(source);
/** Props every element takes (spread to the DOM): a kept file need not name them to accept them. */
const domProp = (prop: string) =>
  /^(?:on[A-Z]\w*|aria-[\w-]+|data-[\w-]+)$/.test(prop) ||
  ["className", "style", "id", "type", "disabled", "children", "key", "ref", "title", "name", "value", "href", "role", "tabIndex", "form", "autoFocus", "hidden", "lang", "dir"].includes(prop);
const mentions = (source: string, word: string) => new RegExp(`(?<![\\w$-])${word}(?![\\w$-])`).test(source);

/**
 * The props a copied file passes to components it imports from `spec` that the kept file there
 * doesn't take: a variant value (variant="primary") the Kairos version lists as a key and the kept
 * one doesn't, or a prop (pending) the Kairos version declares and the kept one never mentions.
 * Only literal values are read; a value worked out at run time is left to the type checker.
 */
export function propMisfits(source: string, spec: string, kept: string, kairos: string): string[] {
  const out = new Set<string>();
  const escaped = spec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const m of source.matchAll(new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*["']${escaped}["']`, "g"))) {
    for (const raw of m[1]!.split(",")) {
      if (/^\s*type\s/.test(raw)) continue;
      const tag = (/\s+as\s+([\w$]+)/.exec(raw)?.[1] ?? raw.trim()).trim();
      if (!/^[A-Z][\w$]*$/.test(tag)) continue;
      for (const el of jsxElements(source, tag)) {
        for (const [prop, values] of literalProps(el.attrs)) {
          if (domProp(prop) || (!declaresProp(kairos, prop) && !values.some((v) => isKey(kairos, v)))) continue;
          if (!mentions(kept, prop)) {
            if (declaresProp(kairos, prop)) out.add(`<${tag} ${prop}>`);
            continue;
          }
          for (const v of values) if (isKey(kairos, v) && !isKey(kept, v)) out.add(`<${tag} ${prop}="${v}">`);
        }
      }
    }
  }
  return [...out];
}

/** A JSX element's props and the string literals each is given (variant="primary", variant={a ? "primary" : "ghost"}). */
function literalProps(attrs: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  let i = 0;
  while (i < attrs.length) {
    const name = /^\s*([A-Za-z_][\w-]*)/.exec(attrs.slice(i));
    if (!name) {
      // Spread props ({...props}) or anything else at the top level: skip one balanced brace group or character.
      if (attrs[i] === "{") i = skipBraces(attrs, i);
      else i++;
      continue;
    }
    i += name[0].length;
    const prop = name[1]!;
    const values = out.get(prop) ?? [];
    out.set(prop, values);
    const eq = /^\s*=\s*/.exec(attrs.slice(i));
    if (!eq) continue;
    i += eq[0].length;
    const ch = attrs[i];
    if (ch === '"' || ch === "'") {
      const end = attrs.indexOf(ch, i + 1);
      values.push(attrs.slice(i + 1, end < 0 ? attrs.length : end));
      i = end < 0 ? attrs.length : end + 1;
    } else if (ch === "{") {
      const end = skipBraces(attrs, i);
      const expr = attrs.slice(i + 1, end - 1);
      // Only the literals an expression can evaluate to: not a callback's or a comparison's.
      if (!/=>|\bfunction\b/.test(expr)) {
        for (const lit of expr.matchAll(/(["'])([\w-]+)\1/g)) {
          const before = expr.slice(0, lit.index).trimEnd();
          if (!/[=!]==?$/.test(before)) values.push(lit[2]!);
        }
      }
      i = end;
    }
  }
  return out;
}

/** The index just past the brace group that opens at `start`, strings respected. */
function skipBraces(text: string, start: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = start; i < text.length; i++) {
    const ch = text[i]!;
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return i + 1;
  }
  return text.length;
}

/**
 * Components that import react-dom need its types under TypeScript; create-next-app has them, a
 * hand-made project may not (TS7016 at build).
 */
async function typesFor(cwd: string, importsReactDom: boolean): Promise<string[]> {
  if (!importsReactDom || !existsSync(join(cwd, "tsconfig.json"))) return [];
  const pkg = await readJsonFile<{ dependencies?: Record<string, string>; devDependencies?: Record<string, string> }>(join(cwd, "package.json"));
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  if (deps["@types/react-dom"]) return [];
  const major = /\d+/.exec(deps["react-dom"] ?? "")?.[0] ?? "19";
  return [`@types/react-dom@^${major}`];
}

/** "Button", "date picker" → "button", "date-picker": the registry's names. */
/** "ButtonGroup", "button group", "data_table" and "BUTTON" are all registry names. */
export const toItemName = (name: string) =>
  name
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[\s_]+/g, "-");

/** Edit distance, for "did you mean". */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const next = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = row[j]!;
      row[j] = next;
    }
  }
  return row[b.length]!;
}

/** Up to three registry names close to a misspelt one. */
export function closest(name: string, names: string[]): string[] {
  return names
    .map((n) => ({ n, d: n.startsWith(name) || n.includes(name) ? 0.5 : distance(name, n) }))
    .filter((x) => x.d <= Math.max(2, Math.floor(name.length / 3)))
    .sort((a, b) => a.d - b.d || a.n.length - b.n.length)
    .slice(0, 3)
    .map((x) => x.n);
}

/** Where a registry file lands in this project. */
export function fileTarget(cwd: string, config: KairosConfig, paths: Record<string, string[]>, file: RegistryFile): string {
  if (file.type === "registry:ui") return join(aliasToDir(cwd, config.aliases.components, paths), basename(file.path));
  if (file.target === "lib/utils.ts") return `${aliasToDir(cwd, config.aliases.utils, paths)}.ts`;
  return join(aliasToDir(cwd, config.aliases.lib, paths), (file.target ?? file.path).replace(/^lib\//, ""));
}

async function requireConfig(cwd: string): Promise<KairosConfig> {
  const config = await readConfig(cwd);
  if (!config) throw new Error(`No ${CONFIG_FILE} in ${cwd}. Run npx kairos-ds init first.`);
  // Every alias must lead somewhere its imports resolve, before anything is written.
  const paths = await readPaths(cwd);
  for (const alias of Object.values(config.aliases)) aliasToDir(cwd, alias, paths);
  return config;
}

export async function add(names: string[], options: Options): Promise<void> {
  if (names.length === 0) throw new Error("Name at least one component: npx kairos-ds add approval");
  const config = await requireConfig(options.cwd);
  const registry = options.registry ?? config.registry;
  const wanted = names.map(toItemName);
  // Check every name up front, so a typo stops the run before anything is copied.
  const index = await fetchIndex(registry).catch(() => null);
  if (index) {
    const known = index.items.map((i) => i.name);
    const unknown = wanted.filter((n) => !known.includes(n));
    if (unknown.length) {
      const lines = unknown.map((n) => {
        const near = closest(n, known);
        return `"${n}" is not in the registry.${near.length ? ` Did you mean ${near.join(", ")}?` : " See npx kairos-ds list."}`;
      });
      throw new Error(lines.join("\n  "));
    }
  }
  const pm = packageManager(options);
  const items = await resolveItems(registry, wanted);
  // A file of yours that is kept (shadcn's button.tsx) must export what the copies import from it.
  await checkKeptFiles(items, options, config);
  // Install first: a failed install leaves no copies importing packages the project doesn't have.
  const { dependencies, importsReactDom } = itemDependencies(items, options.log);
  install(pm, dependencies, options);
  install(pm, await typesFor(options.cwd, importsReactDom), options, true);
  await writeItems(items, options, config);
}

export async function list(filters: string[], options: Options): Promise<void> {
  const config = await readConfig(options.cwd);
  const registry = options.registry ?? config?.registry ?? DEFAULT_REGISTRY;
  let index: RegistryIndex;
  try {
    index = await fetchIndex(registry);
  } catch (error) {
    // Offline: the manifest bundled with this release still lists the components (add needs the registry).
    const bundled = registry.replace(/\/+$/, "") === DEFAULT_REGISTRY.replace(/\/+$/, "") ? bundledManifest() : null;
    if (!bundled) throw error;
    const manifest = JSON.parse(await readFile(bundled, "utf8")) as Manifest;
    options.log(`${error instanceof Error ? error.message : String(error)}\nListing the components bundled with this CLI (${manifest.version}) instead.\n`);
    index = {
      name: "kairos",
      items: manifest.components.map((c) => ({ name: c.slug, type: "registry:ui", description: c.summary, meta: { kind: c.kind } })),
    };
  }
  const items = index.items.filter((i) => i.type === "registry:ui");
  // Words go through the MCP's search: accents, word forms and Spanish ("list botón") all work.
  const ui = filters.length
    ? searchComponents(
        items.map((i) => ({ name: i.title ?? i.name, slug: i.name, kind: (i.meta?.kind ?? "core") as "core" | "agent", summary: i.description ?? "", use: [], avoid: [], parts: [] }) as unknown as ManifestComponent),
        filters.join(" "),
        items.length,
      ).map((r) => items.find((i) => i.name === r.component.slug)!)
    : items;
  if (ui.length === 0) {
    const near = closest(toItemName(filters.join(" ")), items.map((i) => i.name));
    options.log(`No component matches "${filters.join(" ")}".${near.length ? ` Did you mean ${near.join(", ")}?` : ""}`);
    return;
  }
  for (const kind of ["agent", "core"]) {
    options.log(kind === "agent" ? "Agent components" : "Core components");
    for (const item of ui.filter((i) => i.meta?.kind === kind)) {
      options.log(`  ${item.name.padEnd(16)} ${item.description ?? ""}`);
    }
    options.log("");
  }
}

/** Line diff (LCS). Small files only, which is all a component is. */
export function lineDiff(a: string, b: string): string[] {
  const x = a.split("\n");
  const y = b.split("\n");
  const m = x.length;
  const n = y.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) dp[i]![j] = x[i] === y[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const out: string[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (x[i] === y[j]) {
      out.push(`  ${x[i]}`);
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) out.push(`- ${x[i++]}`);
    else out.push(`+ ${y[j++]}`);
  }
  while (i < m) out.push(`- ${x[i++]}`);
  while (j < n) out.push(`+ ${y[j++]}`);
  return out;
}

export async function diff(names: string[], options: Options): Promise<number> {
  if (names.length === 0) throw new Error("Name the components to compare: npx kairos-ds diff button approval");
  const config = await requireConfig(options.cwd);
  const paths = await readPaths(options.cwd);
  let changed = 0;
  // A component's copy depends on the helpers and components it imports: compare those too.
  const items = await resolveItems(options.registry ?? config.registry, names.map(toItemName));
  // cn() included: another one (shadcn's) merges Kairos's classes wrongly, which is worth seeing.
  for (const item of items) {
    const name = item.name;
    for (const file of item.files) {
      const path = fileTarget(options.cwd, config, paths, file);
      if (!existsSync(path)) {
        changed++;
        options.log(`${relative(options.cwd, path)}: not installed (npx kairos-ds add ${name})`);
        continue;
      }
      const local = await readFile(path, "utf8");
      const upstream = rewriteImports(file.content, config.aliases);
      if (local === upstream) {
        options.log(`${relative(options.cwd, path)}: up to date`);
        continue;
      }
      changed++;
      options.log(`--- ${relative(options.cwd, path)} (yours)`);
      options.log(`+++ ${name} (registry)`);
      const lines = lineDiff(local, upstream);
      lines.forEach((line, k) => {
        const near = lines.slice(Math.max(0, k - 2), k + 3).some((l) => !l.startsWith("  "));
        if (near) options.log(line);
      });
    }
  }
  return changed;
}
