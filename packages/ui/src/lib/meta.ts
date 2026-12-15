/**
 * Machine-readable description of a component. One `*.meta.ts` sits next to
 * each component; the build compiles them into `manifest.json`, which feeds
 * the docs, the shadcn-compatible registry, llms.txt, and (later) Figma
 * component generation. Keep it factual: agents act on it.
 */
export type ComponentKind = "core" | "agent";

/** Docs navigation group. Core: inputs to layout. Agent: conversation, execution, trust. */
export type ComponentGroup =
  | "Actions"
  | "Inputs"
  | "Forms"
  | "Overlays"
  | "Navigation"
  | "Data display"
  | "Feedback"
  | "Layout"
  | "Typography"
  | "Media"
  | "Commerce"
  | "Marketing"
  | "Conversation"
  | "Execution"
  | "Trust & control"
  | "Editor"
  | "Booking"
  | "Reviews"
  | "Account"
  | "Status"
  | "Email"
  | "Directory"
  | "Back office";

/**
 * The three families the docs count: Core (the general parts), Agent (kind "agent") and Kits
 * (parts for one kind of product). `kind` only separates agent from the rest; `family` splits that
 * rest into core and kits.
 */
export type ComponentFamily = "core" | "agent" | "kits";

export const KIT_GROUPS: readonly ComponentGroup[] = ["Account", "Commerce", "Booking", "Directory", "Reviews", "Marketing", "Status", "Email", "Back office"];

export function familyOf(meta: { kind: ComponentKind; group?: ComponentGroup }): ComponentFamily {
  if (meta.kind === "agent") return "agent";
  return meta.group && KIT_GROUPS.includes(meta.group) ? "kits" : "core";
}

export interface PropMeta {
  name: string;
  type: string;
  default?: string;
  description: string;
}

export interface VariantMeta {
  /** Prop name, e.g. "variant". Becomes a Figma variant property. */
  name: string;
  values: readonly string[];
  default: string;
  description?: string;
}

export interface PartMeta {
  /** Exported component name, e.g. "DialogContent". */
  name: string;
  /** `data-slot` value rendered on the element. */
  slot: string;
  description: string;
}

export interface ComponentMeta {
  name: string;
  /** File name in src/components without extension; also the registry item name. */
  slug: string;
  kind: ComponentKind;
  /** Docs navigation group. */
  group?: ComponentGroup;
  /** Set by the build from kind and group: core, agent or kits. */
  family?: ComponentFamily;
  /** One sentence: what it is. */
  summary: string;
  /** When to reach for it. */
  use: readonly string[];
  /** When not to, and what to use instead. */
  avoid: readonly string[];
  parts: readonly PartMeta[];
  variants: readonly VariantMeta[];
  props: readonly PropMeta[];
  /** `data-state` and other data attributes it exposes for styling and tests. */
  states: readonly string[];
  /** Semantic tokens the component reads. Figma variable bindings come from here. */
  tokens: readonly string[];
  /** Motion tokens used. */
  motion: readonly string[];
  accessibility: {
    role?: string;
    keyboard: readonly { keys: string; action: string }[];
    notes: readonly string[];
  };
  /** Other registry items it depends on. */
  registryDependencies: readonly string[];
  /** npm packages the copied source needs. */
  dependencies: readonly string[];
  example: string;
  /**
   * The package entry that exports it: "@kairos-ds/ui", or an optional entry
   * such as "@kairos-ds/ui/charts" whose peers must be installed. Filled in
   * by the manifest build from src/<entry>.ts; leave it out of .meta.ts files.
   */
  importPath?: string;
  /** Set by the build: what the component's module exports from its entry, parts first. The import line comes from here. */
  exports?: readonly string[];
}

export function defineMeta<const T extends ComponentMeta>(meta: T): T {
  return meta;
}
