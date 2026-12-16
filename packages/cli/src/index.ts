#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { add, diff, init, list, type Options } from "./commands.ts";
import { mcp } from "./mcp.ts";
import { theme } from "./theme.ts";

const help = `kairos-ds: add Kairos components to your app as source you own.

Usage
  npx kairos-ds init                 Set up kairos.json, the theme and the cn() helper
  npx kairos-ds add <names...>       Copy components and what they need
  npx kairos-ds list [words...]      Show available components, or those matching
  npx kairos-ds diff <names...>      Compare your copies, and what they import, with the
                                     registry (exit 1 if any differ or are missing)
  npx kairos-ds theme                Brand colour, radius, fonts, density (asks if no flags)
  npx kairos-ds mcp                  Run the Kairos MCP server for coding agents (stdio)

Theme options
  --preset <name>        kairos, cobalt, grove, signal or mono
  --primary <#hex>       Your brand colour; Kairos builds the palettes from it
  --neutral <tint>       tinted, warm, cool or pure greys
  --radius <r>           none, small, medium, large, full, or rem
  --font-sans <family>   Google Fonts family for the interface, e.g. "Inter"
  --font-mono <family>   Google Fonts family for code, e.g. "JetBrains Mono"
  --font-subsets <list>  next/font subsets, e.g. latin,latin-ext,cyrillic (default latin)
  --density <d>          compact, comfortable or spacious
  --intensity <i>        calm, subtle or expressive
  --force                Write colours even if they fail the contrast check, or
                         replace a hand-edited theme block or fonts file
  Each run adds to the last: --radius small keeps an earlier --preset. --preset kairos
  goes back to the default colours.

MCP options
  --manifest <path|url>  Manifest to serve (default: the installed @kairos-ds/ui,
                         else the latest from the docs site; offline, the one
                         bundled with this CLI)
  --cwd <dir>            The app to answer for. Without it the MCP uses the
                         kairos.json at or above the current directory, else
                         those below it (a monorepo root), and then gives both
                         the npm package and the CLI imports
  Add it to Claude Code: claude mcp add kairos -- npx -y kairos-ds mcp

Options
  --overwrite      Replace files that differ from the registry
  --dry-run        Show what would happen; write nothing
  --no-install     Don't install npm dependencies
  --registry <u>   Registry URL or local directory
  --cwd <dir>      Project directory (default: current)
  -h, --help       Show this help
  -v, --version    Show the version

Docs: https://kairos.miquelgomis.es/docs/installation`;

/** The nearest directory at or above `from` that holds `file`. */
function findUp(from: string, file: string): string | null {
  for (let dir = resolve(from); ; dir = dirname(dir)) {
    if (existsSync(join(dir, file))) return dir;
    if (dirname(dir) === dir) return null;
  }
}

async function main() {
  const { values, positionals, tokens } = parseArgs({
    allowPositionals: true,
    tokens: true,
    options: {
      overwrite: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      "no-install": { type: "boolean", default: false },
      registry: { type: "string" },
      cwd: { type: "string" },
      help: { type: "boolean", short: "h", default: false },
      version: { type: "boolean", short: "v", default: false },
      preset: { type: "string" },
      primary: { type: "string" },
      neutral: { type: "string" },
      radius: { type: "string" },
      "font-sans": { type: "string" },
      "font-mono": { type: "string" },
      "font-subsets": { type: "string" },
      density: { type: "string" },
      intensity: { type: "string" },
      force: { type: "boolean", default: false },
      manifest: { type: "string" },
    },
  });
  const [command, ...rest] = positionals;
  if (values.version) {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };
    console.log(pkg.version);
    return;
  }
  // A flag another command reads would be silently ignored here (init --preset): say so instead.
  const themeFlags = ["preset", "primary", "neutral", "radius", "font-sans", "font-mono", "font-subsets", "density", "intensity", "force", "dry-run"];
  const flagsOf: Record<string, string[]> = {
    init: ["overwrite", "dry-run", "no-install", "registry"],
    add: ["overwrite", "dry-run", "no-install", "registry"],
    list: ["registry"],
    diff: ["registry"],
    theme: themeFlags,
    mcp: ["manifest"],
  };
  if (command && command in flagsOf && !values.help && !values.version) {
    const allowed = new Set([...flagsOf[command]!, "cwd", "help", "version"]);
    const stray = [...new Set(tokens.flatMap((t) => (t.kind === "option" && !allowed.has(t.name) ? [`--${t.name}`] : [])))];
    if (stray.length) throw new Error(`${command} doesn't take ${stray.join(", ")}. Run npx kairos-ds --help.`);
  }
  const takesNames = new Set(["add", "list", "diff"]);
  if (command && !takesNames.has(command) && rest.length) {
    throw new Error(`${command} takes no names (got "${rest.join(" ")}"). Run npx kairos-ds --help.`);
  }
  // The MCP server speaks JSON-RPC on stdout: it must print nothing else there.
  if (command === "mcp" && !values.help) return mcp({ cwd: values.cwd ?? process.cwd(), manifest: values.manifest });
  if (values.help || !command) {
    console.log(help);
    return;
  }
  // Run from a subfolder: add, diff, list and theme use the nearest kairos.json above it, like git.
  let cwd = values.cwd ?? process.cwd();
  if (!values.cwd && command !== "init") {
    const root = findUp(cwd, "kairos.json");
    if (root && root !== cwd) {
      console.log(`Using ${join(root, "kairos.json")}\n`);
      cwd = root;
    }
  }
  const options: Options = {
    cwd,
    registry: values.registry,
    overwrite: values.overwrite,
    dryRun: values["dry-run"],
    install: !values["no-install"],
    log: (line) => console.log(line),
  };
  if (options.dryRun) console.log("(dry run: nothing will be written)\n");
  switch (command) {
    case "init":
      return init(options);
    case "add":
      return add(rest, options);
    case "list":
      return list(rest, options);
    case "theme":
      return theme(
        {
          preset: values.preset,
          primary: values.primary,
          neutral: values.neutral as never,
          radius: values.radius,
          fontSans: values["font-sans"],
          fontMono: values["font-mono"],
          fontSubsets: values["font-subsets"]?.split(",").map((x) => x.trim()).filter(Boolean),
          density: values.density,
          intensity: values.intensity,
          force: values.force,
        },
        { ...options, interactive: Boolean(process.stdin.isTTY) },
      );
    case "diff":
      process.exitCode = (await diff(rest, options)) > 0 ? 1 : 0;
      return;
    default:
      throw new Error(`Unknown command "${command}". Run npx kairos-ds --help.`);
  }
}

main().catch((error: unknown) => {
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
