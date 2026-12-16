import type { ComponentMeta } from "@kairos-ds/ui";
import exportsJson from "@kairos-ds/ui/exports.json";
// The CLI's own rewrite (Node-free), so these pages show exactly the imports `kairos-ds add` writes.
import {
  DEFAULT_ALIASES,
  localizeExample,
  localizeImports,
  type ExampleContext,
  type ExportsIndex,
  type ManifestComponent,
} from "../../../packages/cli/src/localize";
import { components } from "./docs";

const index = exportsJson as unknown as ExportsIndex;
const project = { file: "kairos.json", aliases: DEFAULT_ALIASES };
const all = components as unknown as ManifestComponent[];
const context: ExampleContext = { components: all, modules: index.modules, moduleTypes: index.moduleTypes };
const own = (c?: ComponentMeta) => (c as unknown as ManifestComponent | undefined) ?? all[0]!;

/** The CLI's default aliases (kairos.json), for prose: where copies and helpers land. */
export const cliAliases = DEFAULT_ALIASES;

/**
 * Code written for the npm package (@kairos-ds/ui) rewritten for a project set up with the CLI:
 * each name imported from the copy that exports it (@/components/ui/toast), helpers from
 * @/lib/kairos/*, cn() from @/lib/utils. `c` is the component the code is for, when there is one.
 */
export function cliCode(code: string, c?: ComponentMeta): string {
  return localizeExample(code, own(c), project, context);
}

/** Only the @kairos-ds/ui import statements of some code, as the CLI rewrites them; "" when it has none. */
export function cliImportsOf(code: string, c?: ComponentMeta): string {
  return localizeImports(code, own(c), project, context);
}
