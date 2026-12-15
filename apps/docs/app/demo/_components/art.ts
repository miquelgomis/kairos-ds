/**
 * Illustrations for the demos, drawn as SVG data URLs so the pages need no image files.
 * They are content (a product's cover, an article's picture), so they carry their own colours.
 */
const svg = (body: string, w = 400, h = 400) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`)}`;

/** A notebook cover on a soft background: colour, band and the shape of its label. */
export function notebookArt(cover: string, background: string, band = "#1b1b1b", label: "round" | "square" | "none" = "square") {
  const tag =
    label === "round"
      ? `<circle cx="200" cy="170" r="34" fill="#fbf7ee" opacity=".92"/>`
      : label === "square"
        ? `<rect x="150" y="140" width="100" height="56" rx="6" fill="#fbf7ee" opacity=".92"/><rect x="166" y="160" width="68" height="4" rx="2" fill="${cover}" opacity=".6"/><rect x="166" y="172" width="44" height="4" rx="2" fill="${cover}" opacity=".4"/>`
        : "";
  return svg(
    `<rect width="400" height="400" fill="${background}"/>` +
      `<rect x="118" y="72" width="172" height="250" rx="14" fill="#000" opacity=".12" transform="translate(8 10)"/>` +
      `<rect x="110" y="70" width="172" height="250" rx="14" fill="${cover}"/>` +
      `<rect x="110" y="70" width="14" height="250" rx="6" fill="#000" opacity=".14"/>` +
      `<rect x="246" y="70" width="9" height="250" fill="${band}" opacity=".85"/>` +
      tag,
  );
}

/** A pen, a pencil or a clip lying on a background. */
export function toolArt(kind: "pen" | "pencils" | "clip" | "cover", color: string, background: string) {
  const body = {
    pen: `<rect x="70" y="188" width="230" height="24" rx="12" fill="${color}" transform="rotate(-28 200 200)"/><path d="M300 188 l40 12 -40 12z" fill="#c9a227" transform="rotate(-28 200 200)"/><rect x="120" y="184" width="70" height="6" rx="3" fill="#d8c48a" transform="rotate(-28 200 200)"/>`,
    pencils: [0, 1, 2].map((i) => `<g transform="rotate(${-34 + i * 10} 200 200) translate(0 ${i * 26 - 26})"><rect x="80" y="192" width="210" height="16" fill="${["#e3b23c", color, "#2f5d50"][i]}"/><path d="M290 192 l30 8 -30 8z" fill="#e9d3b0"/><path d="M312 198 l8 2 -8 2z" fill="#333"/></g>`).join(""),
    clip: `<path d="M170 110 v170 a30 30 0 0 0 60 0 v-150 a18 18 0 0 0 -36 0 v140" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round"/>`,
    cover: `<rect x="100" y="80" width="200" height="240" rx="18" fill="${color}"/><rect x="100" y="80" width="200" height="240" rx="18" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="2" stroke-dasharray="6 6" transform="translate(0 0) scale(1)"/><rect x="190" y="80" width="20" height="240" fill="#000" opacity=".12"/>`,
  }[kind];
  return svg(`<rect width="400" height="400" fill="${background}"/>${body}`);
}

/** An editorial picture: overlapping shapes in a palette, seeded so each article differs. */
export function editorialArt(seed: number, colors: [string, string, string, string]) {
  const [bg, a, b, c] = colors;
  const r = (n: number) => ((Math.sin(seed * 9301 + n * 49297) + 1) / 2) * 0.999;
  return svg(
    `<rect width="800" height="500" fill="${bg}"/>` +
      `<circle cx="${200 + r(1) * 400}" cy="${120 + r(2) * 200}" r="${120 + r(3) * 60}" fill="${a}"/>` +
      `<rect x="${r(4) * 400}" y="${220 + r(5) * 100}" width="${260 + r(6) * 200}" height="220" rx="${r(7) * 40}" fill="${b}" opacity=".92"/>` +
      `<path d="M0 ${380 + r(8) * 60} Q 400 ${300 + r(9) * 80} 800 ${400 + r(10) * 50} V500 H0Z" fill="${c}"/>`,
    800,
    500,
  );
}
