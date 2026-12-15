/**
 * Which theme an element is in, as a CSS condition, for the dark:/light: variants
 * and for subtree overrides (createThemeOverrides with a selector).
 *
 * A theme is set by a marker: .dark / [data-theme="dark"], .light / [data-theme="light"],
 * or [data-theme="system"] (dark or light with the OS). An unmarked :root is dark, as the
 * tokens are. The nearest marker wins, the element's own included, up to three nested
 * themes (dark in light in dark); deeper nesting falls back to the outer rule.
 */
export type ThemeKind = "dark" | "light";
/** The OS colour scheme: decides what [data-theme="system"] means. */
export type SchemeMode = "dark" | "light";

const SYSTEM = '[data-theme="system"]';

/**
 * A condition (zero specificity) that matches an element whose nearest theme is `kind` when the
 * OS scheme is `mode`. Light is "the nearest marker is a light one"; dark is everything else,
 * because an unmarked page is dark. So the two never match the same element.
 */
export function themeCondition(kind: ThemeKind, mode: SchemeMode): string {
  const l = `:where(.light, [data-theme="light"]${mode === "light" ? `, ${SYSTEM}` : ""})`;
  const d = `:where(.dark, [data-theme="dark"]${mode === "dark" ? `, ${SYSTEM}` : ""})`;
  const light = `:where(${l}, :where(${l} *):not(${d}, :where(${l} ${d} *)), :where(${l} ${d} ${l} *):not(${d}))`;
  return kind === "light" ? light : `:not(${light})`;
}

/** Both OS schemes, for wrapping rules in the matching media query. */
export const schemeModes: readonly SchemeMode[] = ["dark", "light"];
