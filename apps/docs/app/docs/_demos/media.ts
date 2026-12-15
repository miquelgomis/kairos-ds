/**
 * Demo imagery drawn here, so the docs never hotlink a third-party image host.
 * `photo(seed)` returns a deterministic abstract composition (shapes from the
 * Pine & Pink language) as an SVG data URI, at any size.
 */

const palettes = [
  { bg: "#0E2A21", a: "#FF7AB8", b: "#FFD45C", c: "#E6F0E9" },
  { bg: "#F1F5F0", a: "#0E2A21", b: "#FF7AB8", c: "#8FD3B0" },
  { bg: "#FFD45C", a: "#0E2A21", b: "#F1F5F0", c: "#FF7AB8" },
  { bg: "#1F4A3A", a: "#E6F0E9", b: "#FFD45C", c: "#FF7AB8" },
  { bg: "#FFE3F0", a: "#0E2A21", b: "#1D6B4F", c: "#FFD45C" },
  { bg: "#E6F0E9", a: "#1D6B4F", b: "#FF7AB8", c: "#0E2A21" },
] as const;

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rng(seed: string) {
  let s = hash(seed) || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

export function photo(seed: string, w = 800, h = 1000): string {
  const r = rng(seed);
  const p = palettes[hash(seed) % palettes.length] ?? palettes[0];
  const m = Math.min(w, h);
  const cx = w * (0.3 + r() * 0.4);
  const cy = h * (0.3 + r() * 0.4);
  const shapes = [
    `<circle cx="${cx}" cy="${cy}" r="${m * (0.22 + r() * 0.12)}" fill="${p.a}"/>`,
    `<path d="M${w * r()} ${h} A ${m * 0.35} ${m * 0.35} 0 0 1 ${w * r() + m * 0.5} ${h} Z" fill="${p.b}"/>`,
    `<rect x="${w * (0.55 + r() * 0.2)}" y="${h * (0.1 + r() * 0.2)}" width="${m * 0.18}" height="${m * 0.18}" rx="${m * 0.03}" fill="${p.c}"/>`,
    `<rect x="${w * 0.08}" y="${h * (0.65 + r() * 0.15)}" width="${w * (0.3 + r() * 0.3)}" height="${m * 0.04}" rx="${m * 0.02}" fill="${p.c}" opacity=".7"/>`,
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${p.bg}"/>${shapes.join("")}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * An image that fails to decode, used on purpose to show an image's error fallback.
 * A data URL with a truncated JPEG header fires the same error event as a broken link,
 * without a network request or a 404 in the console.
 */
export const missingImage = "data:image/jpeg;base64,/9j/AA==";

export const demoVideo = { src: "/demo/kairos-loop.webm", captions: "/demo/kairos-loop.vtt", poster: "/demo/kairos-loop-poster.webp" } as const;
