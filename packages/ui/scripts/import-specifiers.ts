/**
 * Module specifiers of real import/export statements only. Anchored to the start of a line and to an
 * import clause (identifiers, braces, commas, `*`), so `from "report.pdf"` in a comment or
 * `=== "from" ? (` in JSX is never read as a dependency.
 */
const STATIC_IMPORT = /^[ \t]*(?:import|export)[ \t]+(?:type[ \t]+)?[\w$*{},\s]+?[ \t]from[ \t]*"([^"]+)"/gm;
const SIDE_EFFECT_IMPORT = /^[ \t]*import[ \t]*"([^"]+)"/gm;
const DYNAMIC_IMPORT = /\bimport\(\s*"([^"]+)"\s*\)/g;
const NPM_NAME = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*(?:\/[\w.\/-]+)?$/;

export function importSpecifiers(source: string): string[] {
  const specs: string[] = [];
  for (const re of [STATIC_IMPORT, SIDE_EFFECT_IMPORT, DYNAMIC_IMPORT]) {
    for (const [, spec] of source.matchAll(re)) {
      if (!spec) continue;
      if (!spec.startsWith(".") && !spec.startsWith("node:") && !NPM_NAME.test(spec)) {
        throw new Error(`not a valid package specifier: ${JSON.stringify(spec)}`);
      }
      specs.push(spec);
    }
  }
  return specs;
}
