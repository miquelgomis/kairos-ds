// Snapshot of the repository history for the docs site: the changelog and "last updated" dates.
// Builds on Vercel may not have the full git history, so the site reads this file instead.
// Refresh before a release: `node apps/docs/scripts/history.mjs` (read-only git commands).
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });

const commits = git("log", "--format=%h%x09%cI%x09%s")
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [hash, date, subject] = line.split("\t");
    return { hash, date, subject };
  });

// Last commit date for every tracked docs page and component source file.
const files = {};
let current = null;
for (const line of git("log", "--name-only", "--format=@%cI", "--", "apps/docs/app", "packages/ui/src/components", "packages/tokens/src").split("\n")) {
  if (line.startsWith("@")) current = line.slice(1);
  else if (line && current && !(line in files)) files[line] = current;
}

const versions = Object.fromEntries(
  ["ui", "tokens", "cli"].map((p) => {
    const pkg = JSON.parse(execFileSync("cat", [join(root, "packages", p, "package.json")], { encoding: "utf8" }));
    return [pkg.name, pkg.version];
  }),
);

writeFileSync(join(here, "../lib/history.json"), JSON.stringify({ generatedAt: new Date().toISOString(), versions, commits, files }, null, 1) + "\n");
console.log(`${commits.length} commits, ${Object.keys(files).length} files`);
