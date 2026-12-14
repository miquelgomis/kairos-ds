/**
 * @kairos-ds/tokens
 *
 * The single source of truth for Kairos's design decisions. Every other
 * artefact (Tailwind CSS theme, DTCG JSON, docs, agent manifest, a future
 * Figma library) is generated from these modules, so humans, agents and
 * tools always read the same values.
 */
export * from "./color.ts";
export * from "./spring.ts";
export * from "./color-system.ts";
export * from "./foundations.ts";
export * from "./css.ts";
export * from "./dtcg.ts";
export * from "./theming.ts";
