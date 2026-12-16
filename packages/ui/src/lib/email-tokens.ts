/**
 * Kairos tokens as literal values, for HTML email.
 *
 * Mail clients do not read CSS variables, OKLCH or external stylesheets, so
 * email-kit inlines plain hex colours and pixel sizes. These are the
 * resolved values of the semantic tokens in @kairos-ds/tokens (a test keeps
 * them in sync). Override them per email with EmailLayout's `theme`.
 */

export interface EmailPalette {
  /** The canvas around the card (token: background). */
  background: string;
  /** The card that holds the message (token: card). */
  card: string;
  /** Text (token: foreground). */
  foreground: string;
  /** Secondary text: footers, labels, notes (token: muted-foreground). */
  muted: string;
  /** Card outline and dividers (token: border). */
  border: string;
  /** A recessed fill for codes and fact tables (token: raised). */
  raised: string;
  /** The main button (token: primary). */
  primary: string;
  /** Text on the main button (token: primary-foreground). */
  primaryForeground: string;
  /** Inline links. Pink, because a link is the reader's action. */
  link: string;
  /** A stronger divider, visible on the raised fill too (token: rule). */
  rule: string;
  /** Callout and progress accents. Never the only signal: callouts also carry a text label. */
  info: string;
  success: string;
  warning: string;
  destructive: string;
}

/** Pine paper: the light theme. */
export const emailLight: EmailPalette = {
  background: "#f3f8f6",
  card: "#fafcfb",
  foreground: "#0e2f23",
  muted: "#355f4e",
  border: "#d7e5de",
  raised: "#eaf3ee",
  primary: "#b71971",
  primaryForeground: "#ffffff",
  link: "#b71971",
  rule: "#c3d6cd",
  info: "#3a69ad",
  success: "#17662c",
  warning: "#d7aa43",
  destructive: "#be241f",
};

/** Pine night: the dark theme, applied with prefers-color-scheme where the client supports it. */
export const emailDark: EmailPalette = {
  background: "#051f15",
  card: "#0e2f23",
  foreground: "#eaf3ee",
  muted: "#9db8ac",
  border: "#1e4939",
  raised: "#1e4939",
  primary: "#ff80b8",
  primaryForeground: "#051f15",
  link: "#ff80b8",
  rule: "#355f4e",
  info: "#88b3f2",
  success: "#7ec588",
  warning: "#d7aa43",
  destructive: "#ff8b7d",
};

/** Font stacks: the Kairos faces first (used where installed or loaded), then system fallbacks every client has. */
export const emailFonts = {
  sans: "'Funnel Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  display: "'Funnel Display', 'Funnel Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  mono: "'DM Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
} as const;

/** Pixel sizes. Radii follow the Kairos scale, scaled down for a 600px column. */
export const emailMetrics = {
  /** Content width of the message column. */
  width: 600,
  /** Breakpoint for the phone layout. */
  mobile: 480,
  radiusCard: 16,
  radiusWell: 12,
  radiusPill: 9999,
  /** Button height, the 44px touch target. */
  buttonHeight: 44,
} as const;

export interface EmailTheme {
  light: EmailPalette;
  /** null leaves dark mode to the client (some invert colours on their own). */
  dark: EmailPalette | null;
  fonts: { sans: string; display: string; mono: string };
}

export const defaultEmailTheme: EmailTheme = { light: emailLight, dark: emailDark, fonts: emailFonts };

// ── Colour conversion ──────────────────────────────────────────────────

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const hex2 = (n: number) => Math.round(clamp01(n) * 255).toString(16).padStart(2, "0");

/** OKLCH (L 0–1, C, H in degrees) to an sRGB hex string, clipped to the sRGB gamut. */
function oklchToSrgbHex(l: number, c: number, h: number): string {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
  const gamma = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(Math.max(x, 0), 1 / 2.4) - 0.055);
  return `#${lin.map((x) => hex2(gamma(x))).join("")}`;
}

/**
 * Any colour a theme override may use, as something every mail client reads:
 * oklch() becomes sRGB hex; hex, rgb(), hsl() and named colours pass through.
 * Anything else throws: CSS variables can't be resolved here, and the values
 * go into the message's <style>, so only colour syntax may get there.
 */
export function toEmailColor(value: string): string {
  const v = value.trim();
  if (v.startsWith("var(")) throw new Error(`email colours must be literal, got ${v}`);
  const m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*[\d.%]+\s*)?\)$/i.exec(v);
  if (!m) {
    const literal = /^(#[\da-f]{3,4}|#[\da-f]{6}|#[\da-f]{8}|[a-z]+|(rgba?|hsla?)\(\s*[-\d.%,\s/deg]+\))$/i;
    if (!literal.test(v)) throw new Error(`email colours must be hex, rgb(), hsl(), oklch() or a named colour, got ${JSON.stringify(v)}`);
    return v;
  }
  const l = Number(m[1]) / (m[2] ? 100 : 1);
  return oklchToSrgbHex(l, Number(m[3]), Number(m[4]));
}

/** A palette with every value made email-safe. */
export function toEmailPalette<T extends Partial<EmailPalette>>(palette: T): T {
  return Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, typeof v === "string" ? toEmailColor(v) : v])) as T;
}
