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

export const demoVideo = {
  src: "/demo/kairos-loop.webm",
  captions: "/demo/kairos-loop.vtt",
  /** The Spanish subtitles are SubRip, to show the in-browser conversion. */
  captionsEs: "/demo/kairos-loop.es.srt",
  poster: "/demo/kairos-loop-poster.webp",
} as const;

/** English (WebVTT) and Spanish (SRT) subtitles of the demo clip. */
export const demoSubtitles = [
  { src: demoVideo.captions, srclang: "en", label: "English" },
  { src: demoVideo.captionsEs, srclang: "es", label: "Español" },
] as const;

/** Original lines written for the demo tracks, timed to the clips. Pine morning and Pink hour inline LRC; Paper boats an .lrc file. */
export const demoLyrics = {
  pine: `[ti:Pine morning]
[ar:Kairos ensemble]
[00:00.50]Light comes slow through the pines
[00:03.40]Frost lets go of the lines
[00:06.60]Kettle hums, the window wakes
[00:09.80]Every needle holds the day
[00:13.20]Pine morning, stay
[00:16.60]`,
  pink: `[00:00.80]The sun goes soft along the street
[00:04.20]Paint on the walls, warm at our feet
[00:07.80]Nobody hurries, nobody calls
[00:11.40]Pink hour falling on us all
[00:15.00]Pink hour
[00:17.40]`,
  boats: "/demo/audio/paper-boats.lrc",
} as const;

/**
 * Three short original pieces synthesised for the docs (additive synth, no samples), AAC in .m4a.
 * Covers are drawn by photo() so nothing is fetched from elsewhere.
 */
export const demoAudio = [
  { src: "/demo/audio/pine-morning.m4a", title: "Pine morning", artist: "Kairos ensemble", album: "Parts and pieces", cover: photo("cover-pine", 600, 600), duration: 17.9, lyrics: demoLyrics.pine },
  { src: "/demo/audio/pink-hour.m4a", title: "Pink hour", artist: "Kairos ensemble", album: "Parts and pieces", cover: photo("cover-pink-2", 600, 600), duration: 18.2, lyrics: demoLyrics.pink },
  { src: "/demo/audio/paper-boats.m4a", title: "Paper boats", artist: "Kairos ensemble", album: "Parts and pieces", cover: photo("cover-boats-1", 600, 600), duration: 16, lyrics: demoLyrics.boats },
] as const;

const svgUrl = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

/**
 * Sample og:images for the OG preview, drawn in Pine & Pink. "card" is a 1200 × 630 share
 * image with the logo in the top corner and the headline on the left, so the square crop
 * visibly cuts them; "logo" is a 400 × 400 square logo, the classic wrong og:image.
 */
export function ogSample(kind: "card" | "logo" | "small" = "card"): string {
  if (kind === "logo") {
    return svgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#FFD45C"/><circle cx="200" cy="200" r="120" fill="#0E2A21"/><rect x="150" y="140" width="100" height="120" rx="18" fill="#FF7AB8"/><rect x="172" y="168" width="56" height="10" rx="5" fill="#0E2A21"/><rect x="172" y="190" width="40" height="10" rx="5" fill="#0E2A21"/></svg>`,
    );
  }
  const w = kind === "small" ? 480 : 1200;
  const h = kind === "small" ? 252 : 630;
  const bars = [14, 13, 11, 9, 7, 6]
    .map((v, i) => `<rect x="${720 + i * 66}" y="${520 - v * 26}" width="44" height="${v * 26}" rx="12" fill="${i === 5 ? "#FF7AB8" : "#E6F0E9"}" opacity="${i === 5 ? 1 : 0.28 + i * 0.1}"/>`)
    .join("");
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1200 630">` +
      `<rect width="1200" height="630" fill="#0E2A21"/>` +
      `<circle cx="1080" cy="-40" r="260" fill="#1F4A3A"/>` +
      `<circle cx="1010" cy="610" r="120" fill="#FFD45C"/>` +
      `<path d="M0 630 A 260 260 0 0 1 260 370 L 260 630 Z" fill="#1F4A3A"/>` +
      bars +
      `<rect x="700" y="536" width="420" height="4" rx="2" fill="#E6F0E9" opacity=".4"/>` +
      `<g transform="translate(64 60)"><rect width="56" height="56" rx="16" fill="#FF7AB8"/><rect x="14" y="16" width="28" height="6" rx="3" fill="#0E2A21"/><rect x="14" y="28" width="20" height="6" rx="3" fill="#0E2A21"/>` +
      `<text x="76" y="39" font-family="Helvetica, Arial, sans-serif" font-size="30" font-weight="700" fill="#E6F0E9">Paper</text></g>` +
      `<text font-family="Helvetica, Arial, sans-serif" font-weight="800" fill="#F1F5F0" font-size="76" letter-spacing="-2"><tspan x="64" y="300">Build time,</tspan><tspan x="64" y="384" fill="#FF7AB8">halved.</tspan></text>` +
      `<text x="64" y="452" font-family="Helvetica, Arial, sans-serif" font-size="28" fill="#E6F0E9" opacity=".75">CI went from 14 to 6 minutes</text>` +
      `<text x="64" y="560" font-family="ui-monospace, Menlo, monospace" font-size="22" fill="#E6F0E9" opacity=".6">paper.blog/build-time</text>` +
      `</svg>`,
  );
}
