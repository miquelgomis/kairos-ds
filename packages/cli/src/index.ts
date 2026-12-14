#!/usr/bin/env node
import { parseArgs } from "node:util";
import { add, diff, init, list, type Options } from "./commands.ts";

const help = `kairos-ds: add Kairos components to your app as source you own.

Usage
  npx kairos-ds init                 Set up kairos.json, the theme and the cn() helper
  npx kairos-ds add <names...>       Copy components and what they need
  npx kairos-ds list                 Show available components
  npx kairos-ds diff <names...>      Compare your copies with the registry

Options
  --overwrite      Replace files that differ from the registry
  --dry-run        Show what would happen; write nothing
  --no-install     Don't install npm dependencies
  --registry <u>   Registry URL or local directory
  --cwd <dir>      Project directory (default: current)
  -h, --help       Show this help

Docs: https://kairos.miquelgomis.es/docs/installation`;

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      overwrite: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      "no-install": { type: "boolean", default: false },
      registry: { type: "string" },
      cwd: { type: "string" },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  const [command, ...rest] = positionals;
  if (values.help || !command) {
    console.log(help);
    return;
  }
  const options: Options = {
    cwd: values.cwd ?? process.cwd(),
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
      return list(options);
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
