/**
 * create-next-app's globals.css defines --background/--foreground, Geist fonts and an Arial body.
 * Left after the Kairos import, those rules win by source order, so bg-background stops being the
 * Kairos surface and stops following data-theme. Remove the starter's own blocks; report anything else.
 */

interface Block {
  start: number;
  end: number;
  prelude: string;
  body: string;
}

/** Top-level `prelude { body }` blocks, skipping comments and strings. */
function topLevelBlocks(css: string): Block[] {
  const blocks: Block[] = [];
  let depth = 0;
  let start = 0;
  let open = -1;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i]!;
    if (ch === "/" && css[i + 1] === "*") {
      const close = css.indexOf("*/", i + 2);
      i = close < 0 ? css.length : close + 1;
      if (depth === 0) start = i + 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const close = css.indexOf(ch, i + 1);
      i = close < 0 ? css.length : close;
      continue;
    }
    if (ch === ";" && depth === 0) start = i + 1;
    else if (ch === "{") {
      if (depth === 0) open = i;
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0 && open >= 0) {
        blocks.push({ start, end: i + 1, prelude: css.slice(start, open).trim(), body: css.slice(open + 1, i) });
        start = i + 1;
        open = -1;
      }
    }
  }
  return blocks;
}

const declarations = (body: string) =>
  body
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const colon = d.indexOf(":");
      return { prop: d.slice(0, colon).trim(), value: d.slice(colon + 1).trim() };
    });

/** create-next-app's own colours: a :root with other values is the user's palette, not the starter. */
const STARTER_LIGHT: Record<string, string> = { "--background": "#ffffff", "--foreground": "#171717" };
const STARTER_DARK: Record<string, string> = { "--background": "#0a0a0a", "--foreground": "#ededed" };
const STARTER_THEME = new Set(["--color-background", "--color-foreground", "--font-sans", "--font-mono"]);
const squash = (value: string) => value.replace(/\s+/g, "").toLowerCase();

/** A :root that sets only --background / --foreground. */
const isRootColours = (prelude: string, body: string) => {
  const decls = declarations(body);
  return prelude === ":root" && decls.length > 0 && decls.every((d) => d.prop === "--background" || d.prop === "--foreground");
};

function isStarterRoot(prelude: string, body: string, values: Record<string, string>): boolean {
  return isRootColours(prelude, body) && declarations(body).every((d) => squash(d.value) === values[d.prop]);
}

function isStarter(block: Block): boolean {
  const { prelude, body } = block;
  if (isStarterRoot(prelude, body, STARTER_LIGHT)) return true;
  if (/^@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)$/.test(prelude)) {
    const inner = topLevelBlocks(body);
    return inner.length > 0 && inner.every((b) => isStarterRoot(b.prelude, b.body, STARTER_DARK)) && !/\S/.test(inner.reduceRight((s, b) => s.slice(0, b.start) + s.slice(b.end), body));
  }
  if (prelude === "@theme inline") {
    const decls = declarations(body);
    return decls.length > 0 && decls.every((d) => STARTER_THEME.has(d.prop) && /var\(--(background|foreground|font-geist-(sans|mono))\)/.test(d.value));
  }
  if (prelude === "body") {
    const decls = declarations(body);
    return (
      decls.length > 0 &&
      decls.every(
        (d) =>
          (d.prop === "background" && squash(d.value) === "var(--background)") ||
          (d.prop === "color" && squash(d.value) === "var(--foreground)") ||
          (d.prop === "font-family" && squash(d.value) === "arial,helvetica,sans-serif"),
      )
    );
  }
  return false;
}

export function removeStarterCss(css: string): { css: string; removed: string[]; conflicts: number[] } {
  // Never touch the block `npx kairos-ds theme` generates.
  const themeStart = css.indexOf("/* kairos-ds theme: start");
  const themeEnd = themeStart < 0 ? -1 : css.indexOf("/* kairos-ds theme: end */", themeStart);
  const inTheme = (b: Block) => themeStart >= 0 && b.start >= themeStart && (themeEnd < 0 || b.end <= themeEnd);
  const blocks = topLevelBlocks(css);
  // A :root of the starter's shape with other colours is the user's palette: keep it, and the body
  // rule that applies it (reported below as a conflict, never deleted).
  const ownPalette = blocks.some((b) => !inTheme(b) && isRootColours(b.prelude, b.body) && !isStarterRoot(b.prelude, b.body, STARTER_LIGHT));
  const starter = blocks.filter((b) => !inTheme(b) && isStarter(b) && !(ownPalette && b.prelude === "body"));
  let out = css;
  for (const b of [...starter].reverse()) out = out.slice(0, b.start) + out.slice(b.end);
  out = out.replace(/\n{3,}/g, "\n\n");
  // What is left and still redefines the surface colours or the body font: the user's own rules. Report, don't touch.
  const conflicts: number[] = [];
  let theme = false;
  out.split("\n").forEach((line, i) => {
    if (line.includes("kairos-ds theme: start")) theme = true;
    if (line.includes("kairos-ds theme: end")) theme = false;
    if (theme) return;
    if (/^\s*--(background|foreground)\s*:/.test(line) || /^\s*font-family\s*:\s*Arial\b/.test(line)) conflicts.push(i + 1);
  });
  return { css: out, removed: starter.map((b) => b.prelude), conflicts };
}
