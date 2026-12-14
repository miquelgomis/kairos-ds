/**
 * OKLCH colour maths with no dependencies: scale generation, sRGB gamut
 * fitting, hex conversion, WCAG 2 contrast and APCA (advisory).
 *
 * Every colour Kairos emits is gamut-fitted to sRGB first, so the colour
 * that is contrast-tested is exactly the colour that is displayed.
 */

export interface Oklch {
  l: number;
  c: number;
  h: number;
}

export const STEPS = [25, 50, 100, 150, 200, 300, 400, 500, 600, 700, 800, 900, 950, 975] as const;
export type Step = (typeof STEPS)[number];
export type Scale = Record<Step, Oklch>;

/** Perceptual lightness per step. 600 carries white text at AA; 400 carries 950 text at AA. */
const LIGHTNESS: Record<Step, number> = {
  25: 0.99, 50: 0.975, 100: 0.955, 150: 0.935, 200: 0.91, 300: 0.86, 400: 0.76, 500: 0.62,
  600: 0.52, 700: 0.45, 800: 0.37, 900: 0.275, 950: 0.215, 975: 0.16,
};

/** Chroma multiplier per step: colour peaks in the middle and fades at the extremes. */
const CHROMA_CURVE: Record<Step, number> = {
  25: 0.06, 50: 0.12, 100: 0.2, 150: 0.28, 200: 0.38, 300: 0.62, 400: 0.86, 500: 1, 600: 1,
  700: 0.9, 800: 0.76, 900: 0.6, 950: 0.45, 975: 0.36,
};

/**
 * Chroma multiplier for "tinted" neutrals: almost grey paper at the light end,
 * a deep coloured ink at the dark end (pine paper and pine night).
 */
const TINTED_CURVE: Record<Step, number> = {
  25: 0.05, 50: 0.12, 100: 0.2, 150: 0.24, 200: 0.32, 300: 0.44, 400: 0.62, 500: 0.8, 600: 0.95,
  700: 1, 800: 1, 900: 0.8, 950: 0.68, 975: 0.6,
};

/**
 * "peak" fades chroma towards the extremes (brand and status colours).
 * "flat" keeps it constant (a yellow that must stay sunny, or a grey).
 * "tinted" is for neutrals: near-grey paper, deeply coloured ink.
 */
export type ChromaCurve = "peak" | "flat" | "tinted";

export function createScale(hue: number, chroma: number, curve: ChromaCurve = "peak"): Scale {
  const scale = {} as Scale;
  for (const step of STEPS) {
    const c = curve === "flat" ? chroma : chroma * (curve === "tinted" ? TINTED_CURVE : CHROMA_CURVE)[step];
    scale[step] = round(toSrgbGamut({ l: LIGHTNESS[step], c, h: hue }));
  }
  return scale;
}

function round({ l, c, h }: Oklch): Oklch {
  return { l: +l.toFixed(4), c: +c.toFixed(4), h: +h.toFixed(2) };
}

export function toCss({ l, c, h }: Oklch): string {
  return `oklch(${+l.toFixed(4)} ${+c.toFixed(4)} ${+h.toFixed(2)})`;
}

/** OKLCH -> linear sRGB (unclamped). */
function toLinearRgb({ l, c, h }: Oklch): [number, number, number] {
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

function inGamut(rgb: [number, number, number]): boolean {
  return rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);
}

/** Reduce chroma (keeping lightness and hue) until the colour fits sRGB. */
export function toSrgbGamut(color: Oklch): Oklch {
  if (inGamut(toLinearRgb(color))) return color;
  let lo = 0;
  let hi = color.c;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(toLinearRgb({ ...color, c: mid }))) lo = mid;
    else hi = mid;
  }
  return { ...color, c: lo };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const encode = (v: number) => {
  const x = clamp01(v);
  return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
};

/** Gamma-encoded sRGB channels in 0..1. */
export function toSrgb(color: Oklch): [number, number, number] {
  return toLinearRgb(toSrgbGamut(color)).map(encode) as [number, number, number];
}

export function toHex(color: Oklch): string {
  return `#${toSrgb(color).map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** WCAG 2 relative luminance. */
export function luminance(color: Oklch): number {
  const [r, g, b] = toLinearRgb(toSrgbGamut(color)).map(clamp01) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio (1..21). This is the normative gate. */
export function contrastRatio(a: Oklch, b: Oklch): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * APCA 0.0.98G lightness contrast (Lc). Advisory only: WCAG 3 has not settled
 * on an algorithm. Positive = dark text on light background, negative = the reverse.
 */
export function apcaContrast(text: Oklch, background: Oklch): number {
  const y = (c: Oklch) => {
    const [r, g, b] = toSrgb(c);
    const v = 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4;
    return v < 0.022 ? v + (0.022 - v) ** 1.414 : v;
  };
  const yt = y(text);
  const yb = y(background);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) {
    const s = (yb ** 0.56 - yt ** 0.57) * 1.14;
    return s < 0.1 ? 0 : (s - 0.027) * 100;
  }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return s > -0.1 ? 0 : (s + 0.027) * 100;
}
