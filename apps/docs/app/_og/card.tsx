import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/**
 * Social cards (Open Graph and Twitter), 1200×630, rendered at build time.
 * Everything important sits in the centre 630×630 so square crops (Slack,
 * LinkedIn, WhatsApp) keep the title; the corner shapes are allowed to go.
 */
export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const C = {
  pine: "#051f15",
  mist: "#eaf3ee",
  muted: "#9db8ac",
  card: "#0e2f23",
  ink: "#051f15",
  pink: "#ff80b8",
  sun: "#f7cd3a",
};

export type CardShape = "core" | "agent" | "kits" | "wedge" | "quarter" | "bar";

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 600 | 700; style: "normal" }[]> | undefined;
function loadFonts() {
  const file = (n: string) => readFile(join(process.cwd(), "assets/fonts", n));
  fonts ??= Promise.all([file("FunnelDisplay-Bold.ttf"), file("FunnelSans-Regular.ttf"), file("DMMono-Regular.ttf")]).then(([display, sans, mono]) => [
    { name: "Funnel Display", data: display, weight: 700, style: "normal" },
    { name: "Funnel Sans", data: sans, weight: 400, style: "normal" },
    { name: "DM Mono", data: mono, weight: 400, style: "normal" },
  ]);
  return fonts;
}

function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26">
      <rect width="9" height="26" rx="2" fill={C.mist} />
      <path d="M10.5 12.5 L14 0 L26 0 Z" fill={C.pink} />
      <path d="M10.5 14 A13 12 0 0 1 23.5 26 L10.5 26 Z" fill={C.sun} />
    </svg>
  );
}

function Lockup({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: size * 0.26 }}>
      <Mark size={size} />
      <div style={{ fontFamily: "Funnel Display", fontWeight: 700, fontSize: size * 0.98, lineHeight: 0.8, letterSpacing: "-0.03em", color: C.mist, marginBottom: -size * 0.02 }}>
        kairos
      </div>
    </div>
  );
}

/** The family tile: core square on a light tile, agent circle on pink, kits half circle on sun. */
function Tile({ shape, size }: { shape: CardShape; size: number }) {
  const bg = shape === "agent" || shape === "wedge" ? C.pink : shape === "kits" || shape === "quarter" ? C.sun : C.mist;
  const fg = shape === "core" ? C.pink : C.ink;
  const s = size * 0.5;
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: size, height: size, borderRadius: size * 0.28, background: bg }}>
      <svg width={s} height={s} viewBox="0 0 24 24">
        {shape === "core" ? <rect x="2" y="2" width="20" height="20" rx="3" fill={fg} /> : null}
        {shape === "agent" ? <circle cx="12" cy="12" r="10.5" fill={fg} /> : null}
        {shape === "kits" ? <path d="M2 17A10 10 0 0 1 22 17Z" fill={fg} /> : null}
        {shape === "quarter" ? <path d="M2 22 V2 A20 20 0 0 1 22 22 Z" fill={fg} /> : null}
        {shape === "wedge" ? <path d="M2 22 L8 2 L22 2 Z" fill={fg} /> : null}
        {shape === "bar" ? <rect x="7" y="1" width="10" height="22" rx="2" fill={fg} /> : null}
      </svg>
    </div>
  );
}

/** Corner parts: a pink wedge off the top right, a sun quarter off the bottom left. Decoration, cropped first. */
function Corners() {
  return (
    <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: 1200, height: 630 }}>
      <svg width="300" height="300" viewBox="0 0 26 26" style={{ position: "absolute", left: 960, top: -40 }}>
        <path d="M0 26 L6 0 L26 0 Z" fill={C.pink} />
      </svg>
      <svg width="200" height="200" viewBox="0 0 26 26" style={{ position: "absolute", left: -60, top: 450 }}>
        <path d="M0 0 A26 26 0 0 1 26 26 L0 26 Z" fill={C.sun} />
      </svg>
    </div>
  );
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).replace(/[\s,.;:]+\S*$/, "")}…` : s);

/** A docs page or component card. */
export async function renderCard({ title, overline, description, shape, path }: { title: string; overline: string; description: string; shape: CardShape; path: string }) {
  const titleSize = Math.max(56, Math.min(112, Math.floor(1000 / Math.max(6, title.length * 0.56))));
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", height: "100%", background: C.pine, position: "relative", padding: "56px 120px 48px" }}>
        <Corners />
        <Lockup size={40} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexGrow: 1, justifyContent: "center", gap: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <Tile shape={shape} size={96} />
          </div>
          <div style={{ fontFamily: "Funnel Sans", fontSize: 30, color: C.muted }}>{overline}</div>
          <div style={{ fontFamily: "Funnel Display", fontWeight: 700, fontSize: titleSize, lineHeight: 0.98, letterSpacing: "-0.045em", color: C.mist, textAlign: "center", maxWidth: 1000 }}>
            {title}
          </div>
          <div style={{ fontFamily: "Funnel Sans", fontSize: 30, lineHeight: 1.3, color: C.muted, textAlign: "center", maxWidth: 820 }}>{clip(description, 110)}</div>
        </div>
        <div style={{ fontFamily: "DM Mono", fontSize: 20, color: C.muted, maxWidth: 820, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{`kairos.miquelgomis.es${path}`}</div>
      </div>
    ),
    { ...ogSize, fonts: await loadFonts() },
  );
}

/** The home card: the lockup, the line, and the three family shapes. */
export async function renderHome() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", background: C.pine, position: "relative", gap: 40 }}>
        <Corners />
        <Lockup size={110} />
        <div style={{ fontFamily: "Funnel Display", fontWeight: 700, fontSize: 52, lineHeight: 1.05, letterSpacing: "-0.01em", color: C.mist, textAlign: "center", maxWidth: 780 }}>
          Design system parts for React, Next.js and Tailwind
        </div>
        <div style={{ display: "flex", gap: 18 }}>
          <Tile shape="core" size={64} />
          <Tile shape="agent" size={64} />
          <Tile shape="kits" size={64} />
        </div>
      </div>
    ),
    { ...ogSize, fonts: await loadFonts() },
  );
}
