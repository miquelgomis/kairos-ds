// No "use client": themeScript() runs in server layouts, so it can't live in the
// client module of ThemeToggle (a server call to a client export throws).

export type ThemePreference = "light" | "dark" | "system";

export const themes: readonly ThemePreference[] = ["light", "dark", "system"];
export const DEFAULT_KEY = "kairos-theme";

export const isTheme = (value: unknown): value is ThemePreference =>
  typeof value === "string" && (themes as readonly string[]).includes(value);

/** JSON for an inline <script>: "<" escaped, so a value can't close the script element. */
const scriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/**
 * An inline script for <head> that applies the stored theme before first
 * paint, so there is no flash: `<script dangerouslySetInnerHTML={{ __html: themeScript() }} />`.
 */
export function themeScript(storageKey: string = DEFAULT_KEY, fallback: ThemePreference = "system", storageField?: string): string {
  if (!isTheme(fallback)) throw new TypeError(`themeScript: "${String(fallback)}" isn't a theme. Use ${themes.join(", ")}.`);
  const read = storageField
    ? `var t=(JSON.parse(localStorage.getItem(${scriptJson(storageKey)})||"{}")||{})[${scriptJson(storageField)}];`
    : `var t=localStorage.getItem(${scriptJson(storageKey)});`;
  // Storage that throws (blocked, private mode) or a corrupt JSON blob still gets the fallback.
  return `var d=document.documentElement,f=d.dataset.theme||${scriptJson(fallback)};try{${read}d.dataset.theme=(t==="light"||t==="dark"||t==="system")?t:f}catch(e){d.dataset.theme=f}`;
}
