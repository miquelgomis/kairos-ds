import type { CSSProperties } from "react";

/**
 * The parts alphabet (docs/DESIGN-LANGUAGE.md §8). Every family of Kairos
 * components has a shape: core = rounded square, agent = circle, kits = half
 * circle. The logo is a K assembled from three parts: a bar, a wedge and a
 * quarter circle.
 */
export type Family = "core" | "agent" | "kits";

export const familyOf: Record<string, Family> = {
  "Core components": "core",
  "Agent components": "agent",
  Kits: "kits",
};

/** Tile colour per family, with ink-coloured content on top. */
export const familyTile: Record<Family, string> = {
  core: "bg-tile",
  agent: "bg-highlight",
  kits: "bg-sun",
};

export function Shape({
  kind,
  className = "",
  color = "currentColor",
  style,
}: {
  kind: Family | "quarter" | "wedge";
  className?: string;
  color?: string;
  style?: CSSProperties;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true" focusable="false">
      {kind === "core" ? <rect x="2" y="2" width="20" height="20" rx="3" fill={color} /> : null}
      {kind === "agent" ? <circle cx="12" cy="12" r="10.5" fill={color} /> : null}
      {kind === "kits" ? <path d="M2 20 A10 10 0 0 1 22 20 Z" fill={color} transform="translate(0 -3)" /> : null}
      {kind === "quarter" ? <path d="M2 22 V2 A20 20 0 0 1 22 22 Z" fill={color} /> : null}
      {kind === "wedge" ? <path d="M2 22 L8 2 L22 2 Z" fill={color} /> : null}
    </svg>
  );
}

/** The K mark. `animate` snaps the three parts together on load. `bar` recolours the bar (e.g. on an ink panel). */
export function KMark({ className = "", animate = false, bar = "var(--foreground)" }: { className?: string; animate?: boolean; bar?: string }) {
  const a = (name: string, delay: number): CSSProperties | undefined =>
    animate ? ({ ["--k-anim" as string]: name, ["--k-delay" as string]: `${delay}ms` } as CSSProperties) : undefined;
  return (
    <svg viewBox="0 0 30 30" className={className} aria-hidden="true" focusable="false">
      <rect className="k-part" style={a("k-from-left", 0)} x="2" y="2" width="9" height="26" rx="2" fill={bar} />
      <path className="k-part" style={a("k-from-top", 140)} d="M12.5 14.5 L16 2 L28 2 Z" fill="var(--highlight)" />
      <path className="k-part" style={a("k-from-bottom", 260)} d="M12.5 16 A13 12 0 0 1 25.5 28 L12.5 28 Z" fill="var(--sun)" />
    </svg>
  );
}

export function Wordmark({ className = "", size = "md" }: { className?: string; size?: "md" | "lg" }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <KMark className={size === "lg" ? "size-9" : "size-8"} />
      <span className={`font-display font-bold tracking-[-0.045em] ${size === "lg" ? "text-[1.6rem]" : "text-[1.45rem]"}`}>kairos</span>
    </span>
  );
}
