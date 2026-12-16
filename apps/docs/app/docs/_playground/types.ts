import type { ReactNode } from "react";

/** What the playground reads from the manifest for one component. */
export interface ManifestProps {
  variants?: ReadonlyArray<{ name: string; values: readonly string[]; default?: string; description?: string }>;
  props?: ReadonlyArray<{ name: string; type: string; default?: string; description?: string }>;
}

export type Value = string | boolean;

export interface Control {
  name: string;
  kind: "boolean" | "select" | "text" | "number" | "node";
  options?: readonly string[];
  /** "" for a select or field means the prop is left out. */
  default: Value;
  /**
   * The code panel writes this prop even at its panel default, because that default is the playground's own (a sample
   * value from `extra`, or an `override`) and not the component's. Set by controlsFor.
   */
  printDefault?: boolean;
  description?: string;
}

export type Props = Record<string, unknown>;

export interface PlaygroundEntry {
  /** Draws the component from the panel's props. */
  render: (props: Props) => ReactNode;
  /** Controls the manifest doesn't list (children, disabled, sample content), shown first. */
  extra?: Control[];
  /** A sample for each ReactNode prop: a switch shows or hides it. */
  nodes?: Record<string, ReactNode>;
  /** How each sample reads in the code panel. Default `<Icon />`. */
  nodeCode?: Record<string, string>;
  /** Props that make no sense on a stage (asChild, callbacks, storage keys). */
  skip?: string[];
  /** Changes to a generated control, such as a better default. */
  override?: Record<string, Partial<Control>>;
  /** The code panel, when the component is more than one element. Gets the root's attributes. */
  code?: (attrs: string, values: Record<string, Value>) => string;
  /** Classes of the box the component sits in. Default `min-w-0`; fields and wide components set a width. */
  stageClassName?: string;
}

/** A string prop, or "" for anything else. */
export const text = (v: unknown) => (typeof v === "string" ? v : "");
/** The props without the named ones (the playground-only controls). */
export const pick = (p: Props, ...names: string[]) => {
  const rest = { ...p };
  for (const n of names) delete rest[n];
  return rest;
};
/** `Name attrs`, for the code panel. */
export const join = (name: string, attrs: string) => (attrs ? `${name} ${attrs}` : name);
/** Stage width for fields: a form column, narrower on phones. */
export const field = "w-[min(22rem,calc(100vw-6rem))]";
