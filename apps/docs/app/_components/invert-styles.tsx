import { semanticNames, themes, type ColorRef } from "@kairos-ds/tokens";

const ref = (r: ColorRef) => (r === "white" ? "oklch(1 0 0)" : r === "black" ? "oklch(0 0 0)" : `var(--kairos-${r.replace(".", "-")})`);
const lines = (t: "dark" | "light") =>
  `color-scheme:${t};${semanticNames.map((n) => `--${n}:${ref(themes[t][n])};`).join("")}--tile:${t === "light" ? "var(--kairos-chronos-200)" : "var(--kairos-neutral-100)"};background-color:var(--background);color:var(--foreground);`;

/**
 * `.theme-invert` shows the opposite theme of the page, so one screen shows
 * both. Generated from the token maps, so it never drifts from the theme.
 */
const css = `
:where(:root,[data-theme="dark"]) .theme-invert{${lines("light")}}
:where([data-theme="light"]) .theme-invert{${lines("dark")}}
@media (prefers-color-scheme: light){:where([data-theme="system"]) .theme-invert{${lines("dark")}}}
`;

export function InvertStyles() {
  return <style href="kairos-invert" precedence="default">{css}</style>;
}
