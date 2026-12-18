"use client";

import * as React from "react";
import { announce as speak } from "../lib/announce.ts";

/*
 * Confetti for the moments a person finishes something: an order placed, a
 * first project created, a goal reached. One canvas per target, one
 * requestAnimationFrame loop, no dependencies.
 *
 * The particles are the Kairos family shapes (rounded square, circle, half
 * circle) plus thin ribbons, painted with colours read from the theme tokens
 * at the moment of firing, so a brand override or a light panel inside a dark
 * page gets its own confetti.
 *
 * Motion tiers: data-motion="off" draws nothing, "reduced" (or the OS
 * setting) shows a short sticker pop around the origin that fades in place,
 * "full" overrides the OS setting.
 */

// ---------------------------------------------------------------------------
// Public types

/** The Kairos family shapes plus a thin ribbon. */
export type ConfettiBuiltinShape = "square" | "circle" | "half" | "ribbon";

/**
 * A particle shape. Built-ins by name, an SVG path (`{ path, size }` where
 * size is the path's square viewBox, 24 by default), or a text glyph
 * (`{ text: "🎉" }`, `{ text: "★" }`). A bare string that is not a built-in
 * name is read as a path when it starts with M, otherwise as a glyph.
 */
export type ConfettiShape =
  | ConfettiBuiltinShape
  | { path: string; size?: number }
  | { text: string }
  | (string & {});

export type ConfettiPreset = "burst" | "cannons" | "shower" | "fireworks" | "pop";

/** Fractions of the target (0–1), a viewport point, an element, or a ref to one. */
export type ConfettiOrigin =
  | { x: number; y: number }
  | { clientX: number; clientY: number }
  | Element
  | React.RefObject<Element | null>;

export interface ConfettiOptions {
  /** The choreography. Default "burst". */
  preset?: ConfettiPreset;
  /** Where the confetti comes from. An element (or ref) bursts from its centre. Ignored by cannons and shower. */
  origin?: ConfettiOrigin;
  /** Particles in total, across every volley of the preset. Capped per target. 0 draws nothing. */
  particleCount?: number;
  /** Cone width in degrees. */
  spread?: number;
  /** Launch direction in degrees: 90 is up, 0 is right. */
  angle?: number;
  /** Launch speed in px per frame at 60fps, before scaling to the target's size. */
  velocity?: number;
  /** Gravity multiplier. 1 is the preset's default. */
  gravity?: number;
  /** Velocity kept per frame (air drag), 0–1. Lower stops sooner. */
  decay?: number;
  /** How long a particle lives in ms before it fades out. NaN, 0 or negative uses the preset's default. */
  duration?: number;
  /** Size multiplier. Default 1. */
  scalar?: number;
  /** Shapes to draw, picked at random. Repeat a shape to weight it. */
  shapes?: readonly ConfettiShape[];
  /**
   * Colours, picked at random. Any CSS colour, or a token name ("highlight",
   * "sun", "ai") read from the theme at fire time. Default: highlight,
   * primary, sun, foreground, ink and ai.
   */
  colors?: readonly string[];
  /** Stacking order of the full-screen canvas. Default the `max` layer (`var(--z-max)`), above toasts. */
  zIndex?: number;
  /** Draw inside this element instead of over the whole viewport. */
  container?: Element | React.RefObject<Element | null> | null;
  /** Text spoken by screen readers when it fires, e.g. "Order placed". */
  announce?: string;
  /** Override the motion tier read from data-motion and the OS. */
  motion?: "full" | "reduced" | "off";
  /** Stops this call and removes its particles. */
  signal?: AbortSignal;
}

export type ConfettiMotion = "full" | "reduced" | "off";

// ---------------------------------------------------------------------------
// Environment helpers

const isBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";

function resolveElement(value: Element | React.RefObject<Element | null> | null | undefined): Element | null {
  if (!value) return null;
  if (isBrowser() && value instanceof Element) return value;
  if (typeof value === "object" && "current" in value) return value.current ?? null;
  return null;
}

function isElementOrigin(origin: ConfettiOrigin | undefined): origin is Element | React.RefObject<Element | null> {
  if (!origin) return false;
  if (isBrowser() && origin instanceof Element) return true;
  return typeof origin === "object" && "current" in origin;
}

/**
 * The motion tier that applies at an element: the closest data-motion wins,
 * then the root's, then the OS setting. "full" overrides the OS.
 */
export function confettiMotion(scope?: Element | null): ConfettiMotion {
  if (!isBrowser()) return "off";
  const tagged = (scope ?? document.documentElement).closest("[data-motion]") ?? document.documentElement;
  const tier = tagged.getAttribute("data-motion");
  if (tier === "off" || tier === "reduced" || tier === "full") return tier;
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "reduced" : "full";
}

// ---------------------------------------------------------------------------
// Colour: tokens are read at fire time and normalised to rgb so the back face
// of a flipping piece can be a shade darker.

interface Paint {
  front: string;
  back: string;
}

const DEFAULT_COLORS: readonly string[] = ["highlight", "highlight", "highlight", "primary", "sun", "sun", "foreground", "foreground", "ink", "ai"];

let probeCtx: CanvasRenderingContext2D | null | undefined;
const rgbCache = new Map<string, [number, number, number] | null>();

function toRgb(color: string): [number, number, number] | null {
  if (rgbCache.has(color)) return rgbCache.get(color)!;
  let out: [number, number, number] | null = null;
  try {
    if (probeCtx === undefined) {
      const c = document.createElement("canvas");
      c.width = c.height = 1;
      probeCtx = c.getContext("2d", { willReadFrequently: true } as CanvasRenderingContext2DSettings);
    }
    if (probeCtx && typeof probeCtx.getImageData === "function") {
      probeCtx.clearRect(0, 0, 1, 1);
      probeCtx.fillStyle = "#000";
      probeCtx.fillStyle = color;
      probeCtx.fillRect(0, 0, 1, 1);
      const d = probeCtx.getImageData(0, 0, 1, 1).data;
      if (d && d.length >= 3) out = [d[0]!, d[1]!, d[2]!];
    }
  } catch {
    out = null;
  }
  rgbCache.set(color, out);
  return out;
}

function luminance([r, g, b]: [number, number, number]) {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}

function contrast(a: [number, number, number], b: [number, number, number]) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}

function readToken(scope: Element, name: string): string {
  try {
    return getComputedStyle(scope).getPropertyValue(`--${name}`).trim();
  } catch {
    return "";
  }
}

function resolvePaints(scope: Element, colors: readonly string[] | undefined): Paint[] {
  const usingDefaults = !colors || colors.length === 0;
  const list = usingDefaults ? DEFAULT_COLORS : colors;
  const bgRaw = readToken(scope, "background");
  const bg = bgRaw ? toRgb(bgRaw) : null;
  const paints: Paint[] = [];
  for (const entry of list) {
    const raw = /^[a-z][a-z0-9-]*$/i.test(entry) ? readToken(scope, entry) || entry : entry;
    const rgb = toRgb(raw);
    // A default token that disappears against the canvas (ink on pine night) sits out.
    if (usingDefaults && rgb && bg && contrast(rgb, bg) < 1.35) continue;
    if (!rgb) {
      paints.push({ front: raw, back: raw });
      continue;
    }
    const shade = (k: number) => `rgb(${Math.round(rgb[0] * k)}, ${Math.round(rgb[1] * k)}, ${Math.round(rgb[2] * k)})`;
    paints.push({ front: `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`, back: shade(0.82) });
  }
  return paints.length ? paints : [{ front: "rgb(255, 128, 184)", back: "rgb(199, 100, 144)" }];
}

// ---------------------------------------------------------------------------
// Shapes

type ResolvedShape =
  | { kind: ConfettiBuiltinShape }
  | { kind: "path"; path: Path2D | null; size: number }
  | { kind: "text"; text: string; emoji: boolean };

const BUILTIN = new Set<string>(["square", "circle", "half", "ribbon"]);
const DEFAULT_SHAPES: readonly ConfettiShape[] = ["square", "square", "square", "circle", "circle", "half", "half", "ribbon", "ribbon"];
const pathCache = new Map<string, Path2D | null>();

function resolveShape(shape: ConfettiShape): ResolvedShape {
  let path: string | undefined;
  let size = 24;
  let text: string | undefined;
  if (typeof shape === "string") {
    if (BUILTIN.has(shape)) return { kind: shape as ConfettiBuiltinShape };
    if (/^\s*[Mm][\s\d.,-]/.test(shape)) path = shape;
    else text = shape;
  } else if ("path" in shape) {
    path = shape.path;
    size = shape.size ?? 24;
  } else {
    text = shape.text;
  }
  if (path !== undefined) {
    if (!pathCache.has(path)) {
      let p: Path2D | null = null;
      try {
        p = typeof Path2D === "function" ? new Path2D(path) : null;
      } catch {
        p = null;
      }
      pathCache.set(path, p);
    }
    return { kind: "path", path: pathCache.get(path)!, size };
  }
  const glyph = text ?? "★";
  // Emoji carry their own colours and should not be mirrored by the flip.
  return { kind: "text", text: glyph, emoji: /\p{Extended_Pictographic}/u.test(glyph) };
}

// ---------------------------------------------------------------------------
// Particles and scenes

interface Job {
  alive: number;
  pending: number;
  done: boolean;
  finished?: boolean;
  resolve: () => void;
  onAbort?: () => void;
  signal?: AbortSignal;
}

interface Particle {
  job: Job;
  shape: ResolvedShape;
  paint: Paint;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  decay: number;
  size: number;
  rot: number;
  spin: number;
  tilt: number;
  tiltSpeed: number;
  wobble: number;
  wobbleSpeed: number;
  flutter: number;
  age: number;
  life: number;
  /** Sticker: no physics, fades in and out where it was placed. */
  still: boolean;
}

interface Spawn {
  at: number;
  job: Job;
  make: (scene: Scene) => Particle[];
}

const MAX_PARTICLES = 500;
const MAX_DPR = 2;
const FRAME = 1000 / 60;

class Scene {
  readonly target: Element | null;
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  particles: Particle[] = [];
  spawns: Spawn[] = [];
  time = 0;
  width = 0;
  height = 0;
  dpr = 1;
  private raf = 0;
  private last = 0;
  private restorePosition: string | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private readonly onResize = () => this.measure();
  private readonly onVisibility = () => {
    if (document.hidden) this.stop();
    else this.start();
  };

  constructor(target: Element | null, canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    this.target = target;
    this.canvas = canvas;
    this.ctx = ctx;
    if (target instanceof HTMLElement && getComputedStyle(target).position === "static") {
      this.restorePosition = target.style.position;
      target.style.position = "relative";
    }
    (target ?? document.body).append(canvas);
    this.measure();
    if (target && typeof ResizeObserver === "function") {
      this.resizeObserver = new ResizeObserver(this.onResize);
      this.resizeObserver.observe(target);
    } else {
      window.addEventListener("resize", this.onResize);
    }
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  /** The target's box in viewport coordinates. */
  rect(): { left: number; top: number; width: number; height: number } {
    if (this.target) {
      const r = this.target.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    }
    return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
  }

  measure() {
    const { width, height } = this.rect();
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  /** Velocity and size scale: a small card gets a smaller, slower burst than a full page. */
  get scale() {
    return Math.min(1.15, Math.max(0.5, Math.min(this.width, this.height) / 720));
  }

  get room() {
    return Math.max(0, MAX_PARTICLES - this.particles.length);
  }

  start() {
    if (this.raf || document.hidden) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private readonly tick = (now: number) => {
    this.raf = 0;
    if (this.target && !this.target.isConnected) {
      this.destroy();
      return;
    }
    // Clamp the step: a dropped frame or a tab coming back never teleports particles.
    const dt = this.last ? Math.min(50, Math.max(0, now - this.last)) : FRAME;
    this.last = now;
    this.step(dt);
    this.draw();
    if (this.particles.length || this.spawns.length) this.raf = requestAnimationFrame(this.tick);
    else this.destroy();
  };

  step(dt: number) {
    this.time += dt;
    if (this.spawns.length) {
      const due = this.spawns.filter((s) => s.at <= this.time);
      if (due.length) {
        this.spawns = this.spawns.filter((s) => s.at > this.time);
        for (const s of due) {
          s.job.pending--;
          if (!s.job.done) {
            const made = s.make(this).slice(0, this.room);
            s.job.alive += made.length;
            this.particles.push(...made);
          }
          settle(s.job);
        }
      }
    }
    const k = dt / FRAME;
    const margin = 60;
    const kept: Particle[] = [];
    for (const p of this.particles) {
      if (p.job.done) continue;
      p.age += dt;
      if (!p.still) {
        const drag = Math.pow(p.decay, k);
        p.vx *= drag;
        p.vy = p.vy * drag + p.gravity * k;
        p.wobble += p.wobbleSpeed * k;
        // Paper flutters more as it slows down.
        const slow = 1 - Math.min(1, Math.hypot(p.vx, p.vy) / 14);
        p.x += (p.vx + Math.sin(p.wobble) * p.flutter * slow) * k;
        p.y += p.vy * k;
        p.rot += p.spin * k;
        p.tilt += p.tiltSpeed * k;
      }
      const gone = p.age >= p.life || p.y - p.size > this.height + margin || p.x < -margin * 4 || p.x > this.width + margin * 4;
      if (gone) {
        p.job.alive--;
        settle(p.job);
      } else kept.push(p);
    }
    this.particles = kept;
  }

  draw() {
    const { ctx, dpr } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const p of this.particles) {
      const alpha = opacity(p);
      if (alpha <= 0.01) continue;
      ctx.globalAlpha = alpha;
      const flip = p.still ? 1 : Math.cos(p.tilt);
      const sx = p.still ? stickerScale(p) : 1;
      ctx.setTransform(dpr * sx, 0, 0, dpr * sx, p.x * dpr, p.y * dpr);
      ctx.rotate(p.rot);
      paint(ctx, p, flip);
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  kill(job: Job) {
    job.done = true;
    this.particles = this.particles.filter((p) => p.job !== job);
    this.spawns = this.spawns.filter((s) => s.job !== job);
    job.alive = 0;
    job.pending = 0;
    settle(job);
    if (!this.particles.length && !this.spawns.length) this.destroy();
  }

  destroy() {
    this.stop();
    for (const p of this.particles) p.job.alive--;
    for (const s of this.spawns) s.job.pending--;
    const jobs = new Set([...this.particles.map((p) => p.job), ...this.spawns.map((s) => s.job)]);
    this.particles = [];
    this.spawns = [];
    for (const job of jobs) {
      job.alive = 0;
      job.pending = 0;
      settle(job);
    }
    this.canvas.remove();
    this.resizeObserver?.disconnect();
    window.removeEventListener("resize", this.onResize);
    document.removeEventListener("visibilitychange", this.onVisibility);
    if (this.restorePosition !== null && this.target instanceof HTMLElement) this.target.style.position = this.restorePosition;
    scenes.delete(this.target ?? FULLSCREEN);
  }
}

function settle(job: Job) {
  if (job.alive <= 0 && job.pending <= 0 && !job.finished) {
    job.finished = true;
    job.signal?.removeEventListener("abort", job.onAbort!);
    job.resolve();
  }
}

function opacity(p: Particle) {
  if (p.still) {
    const fadeIn = 160;
    const fadeOut = 420;
    if (p.age < fadeIn) return p.age / fadeIn;
    return Math.max(0, Math.min(1, (p.life - p.age) / fadeOut));
  }
  const fade = Math.min(700, p.life * 0.3);
  return Math.max(0, Math.min(1, (p.life - p.age) / fade));
}

function stickerScale(p: Particle) {
  // A small settle, not a flight: 0.9 → 1 while it fades in.
  return 0.9 + 0.1 * Math.min(1, p.age / 160);
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paint(ctx: CanvasRenderingContext2D, p: Particle, flip: number) {
  const s = p.size;
  const face = flip < 0 ? p.paint.back : p.paint.front;
  const shape = p.shape;
  if (shape.kind === "text") {
    // Glyphs tumble without mirroring: they squash between 60% and 100%.
    ctx.scale(1, shape.emoji ? 0.6 + 0.4 * Math.abs(flip) : flip);
    ctx.fillStyle = face;
    ctx.font = `${Math.round(s * 1.5)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(shape.text, 0, 0);
    return;
  }
  if (shape.kind === "ribbon") {
    // A thin streamer whose wave and width breathe as it twists.
    const len = s * 2.1;
    const amp = s * 0.42 * Math.sin(p.wobble * 1.3);
    ctx.strokeStyle = face;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1, s * 0.3 * (0.35 + 0.65 * Math.abs(flip)));
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.bezierCurveTo(-len / 6, -amp, len / 6, amp, len / 2, 0);
    ctx.stroke();
    return;
  }
  ctx.scale(1, flip);
  ctx.fillStyle = face;
  if (shape.kind === "path") {
    if (!shape.path) return;
    const k = (s * 1.25) / shape.size;
    ctx.scale(k, k);
    ctx.translate(-shape.size / 2, -shape.size / 2);
    ctx.fill(shape.path);
    return;
  }
  if (shape.kind === "square") {
    roundedRect(ctx, -s / 2, -s / 2, s, s, s * 0.26);
    ctx.fill();
  } else if (shape.kind === "circle") {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Half circle, centred on its centre of mass so it spins true.
    const r = s * 0.62;
    const c = (4 * r) / (3 * Math.PI);
    ctx.beginPath();
    ctx.arc(0, c, r, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// Scene registry

const FULLSCREEN = {} as Element;
const scenes = new Map<Element, Scene>();

function sceneFor(target: Element | null, zIndex: number | undefined): Scene | null {
  const key = target ?? FULLSCREEN;
  const existing = scenes.get(key);
  if (existing) {
    if (!target && zIndex !== undefined) existing.canvas.style.zIndex = String(zIndex);
    return existing;
  }
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.setAttribute("role", "presentation");
  canvas.setAttribute("data-slot", "confetti-canvas");
  canvas.tabIndex = -1;
  Object.assign(canvas.style, {
    position: target ? "absolute" : "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: target ? "1" : zIndex === undefined ? "var(--z-max, 9999)" : String(zIndex),
    // Never part of layout or the focus order.
    display: "block",
    border: "0",
    margin: "0",
    padding: "0",
  } satisfies Partial<CSSStyleDeclaration>);
  if (target) canvas.style.borderRadius = "inherit";
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  const scene = new Scene(target, canvas, ctx);
  scenes.set(key, scene);
  return scene;
}

// ---------------------------------------------------------------------------
// Choreography

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
const rad = (deg: number) => (deg * Math.PI) / 180;

interface Volley {
  /** Delay in ms from the call. */
  at: number;
  count: number;
  x: number;
  y: number;
  angle: number;
  spread: number;
  velocity: number;
  gravity: number;
  decay: number;
  life: number;
  scalar: number;
  /** Spawn across the top edge instead of from a point. */
  rain?: boolean;
  /** Restrict the paints of this volley (fireworks use one colour family per shell). */
  paints?: Paint[];
}

interface Context {
  scene: Scene;
  origin: { x: number; y: number } | null;
  /** Half size of the origin element, used to start pieces at its edge. */
  originBox: { w: number; h: number } | null;
  opts: ConfettiOptions;
  paints: Paint[];
}

/** Splits total across the parts; the shares add up to it (no piece is forced onto an empty volley). */
function shareOut(total: number, parts: readonly number[]) {
  let given = 0;
  let sum = 0;
  return parts.map((f) => {
    sum += f;
    const upTo = Math.round(total * sum);
    const n = Math.max(0, upTo - given);
    given += n;
    return n;
  });
}

/**
 * The numeric options with every value a burst can use: NaN, Infinity and
 * out-of-range values fall back to the preset's default (a NaN duration
 * with no velocity and no gravity never finished), and particleCount is a
 * whole number from 0.
 */
function usableOptions(options: ConfettiOptions): ConfettiOptions {
  const finite = (n: number | undefined) => (typeof n === "number" && Number.isFinite(n) ? n : undefined);
  const positive = (n: number | undefined) => {
    const v = finite(n);
    return v !== undefined && v > 0 ? v : undefined;
  };
  const count = finite(options.particleCount);
  const decay = finite(options.decay);
  return {
    ...options,
    particleCount: count === undefined ? undefined : Math.max(0, Math.floor(count)),
    spread: finite(options.spread),
    angle: finite(options.angle),
    velocity: finite(options.velocity),
    gravity: finite(options.gravity),
    decay: decay !== undefined && decay > 0 && decay <= 1 ? decay : undefined,
    duration: positive(options.duration),
    scalar: positive(options.scalar),
  };
}

function volleys(preset: ConfettiPreset, c: Context): Volley[] {
  const { scene, opts } = c;
  const S = scene.scale;
  const W = scene.width;
  const H = scene.height;
  const g = (base: number) => base * (opts.gravity ?? 1) * S;
  const v = (base: number) => (opts.velocity ?? base) * S;
  const scalar = opts.scalar ?? 1;
  const center = c.origin ?? { x: W / 2, y: H * 0.6 };
  const phone = Math.min(W, H) < 520 ? 0.7 : 1;
  const count = (base: number) => Math.round((opts.particleCount ?? base) * (opts.particleCount !== undefined ? 1 : phone));

  switch (preset) {
    case "cannons": {
      const total = count(200);
      const spread = opts.spread ?? 50;
      const vel = v(Math.min(70, 34 + H / 22));
      const life = opts.duration ?? 3600;
      const decay = opts.decay ?? 0.92;
      const out: Volley[] = [];
      // Two volleys per side, the second a beat later and a touch softer.
      [0, 220].forEach((at, i) => {
        const n = Math.round((total / 2) * (i === 0 ? 0.6 : 0.4));
        const vel2 = vel * (i === 0 ? 1 : 0.85);
        out.push({ at, count: n, x: 0, y: H, angle: opts.angle ?? 62, spread, velocity: vel2, gravity: g(0.5), decay, life, scalar });
        out.push({ at: at + 40, count: n, x: W, y: H, angle: 180 - (opts.angle ?? 62), spread, velocity: vel2, gravity: g(0.5), decay, life, scalar });
      });
      return out;
    }
    case "shower": {
      const total = count(170);
      const life = opts.duration ?? Math.max(4200, (H / 2.6) * FRAME * 1.15);
      const batches = 18;
      return Array.from({ length: batches }, (_, i) => ({
        at: i * 85,
        // The total spread evenly across the batches, adding up to it.
        count: Math.round(((i + 1) * total) / batches) - Math.round((i * total) / batches),
        x: 0,
        y: -24,
        angle: opts.angle ?? 270,
        spread: opts.spread ?? 30,
        velocity: v(3),
        gravity: g(0.11),
        decay: opts.decay ?? 0.965,
        life,
        scalar,
        rain: true,
      }));
    }
    case "fireworks": {
      const shells = 5;
      const total = count(260);
      const life = opts.duration ?? 2600;
      const out: Volley[] = [];
      for (let i = 0; i < shells; i++) {
        const x = c.origin && i === 0 ? c.origin.x : W * rand(0.18, 0.82);
        const y = c.origin && i === 0 ? c.origin.y : H * rand(0.18, 0.5);
        const main = pick(c.paints);
        const accent = pick(c.paints);
        out.push({
          at: i * 380 + rand(-40, 40) * (i ? 1 : 0),
          count: Math.round(((i + 1) * total) / shells) - Math.round((i * total) / shells),
          x,
          y,
          angle: opts.angle ?? 90,
          spread: opts.spread ?? 360,
          velocity: v(26) * rand(0.9, 1.1),
          gravity: g(0.32),
          decay: opts.decay ?? 0.915,
          life,
          scalar: scalar * 0.85,
          // Each shell reads as one colour with a few sparks of another.
          paints: [main, main, main, accent],
        });
      }
      return out;
    }
    case "pop": {
      return [
        {
          at: 0,
          count: count(30),
          x: center.x,
          y: center.y,
          angle: opts.angle ?? 90,
          spread: opts.spread ?? 360,
          // A pop is the same small size everywhere: it does not scale with the target.
          velocity: opts.velocity ?? 11,
          gravity: 0.3 * (opts.gravity ?? 1),
          decay: opts.decay ?? 0.88,
          life: opts.duration ?? 1100,
          scalar: scalar * 0.72,
        },
      ];
    }
    default: {
      // A layered burst: a fast narrow core, a wide soft halo and a few slow
      // heavy pieces. Layering is what makes it read as real paper.
      const total = count(c.origin ? 140 : 180);
      const spread = opts.spread ?? 80;
      const vel = v(c.originBox ? 38 : 46);
      const life = opts.duration ?? 3000;
      const decay = opts.decay ?? 0.9;
      const base = { at: 0, x: center.x, y: center.y, angle: opts.angle ?? 90, gravity: g(0.55), life } as const;
      const [a, b, d, e, f] = shareOut(total, [0.25, 0.2, 0.3, 0.12, 0.13]);
      return [
        { ...base, count: a!, spread: spread * 0.35, velocity: vel * 1.2, decay, scalar },
        { ...base, count: b!, spread: spread * 0.75, velocity: vel, decay, scalar },
        { ...base, count: d!, spread: spread * 1.25, velocity: vel * 0.9, decay: decay + 0.01, scalar: scalar * 0.8 },
        { ...base, count: e!, spread: spread * 1.5, velocity: vel * 0.55, decay: decay + 0.02, scalar: scalar * 1.2 },
        { ...base, count: f!, spread: spread * 1.5, velocity: vel, decay, scalar },
      ];
    }
  }
}

function makeParticle(job: Job, shape: ResolvedShape, paint: Paint, x: number, y: number, vx: number, vy: number, gravity: number, decay: number, size: number, life: number): Particle {
  const ribbon = shape.kind === "ribbon";
  const circle = shape.kind === "circle";
  return {
    job,
    shape,
    paint,
    x,
    y,
    vx,
    vy,
    // Ribbons catch more air: lighter and draggier.
    gravity: ribbon ? gravity * 0.8 : gravity,
    decay: ribbon ? decay - 0.012 : decay,
    size,
    rot: rand(0, Math.PI * 2),
    spin: rand(-0.12, 0.12) * (ribbon ? 0.6 : 1),
    tilt: rand(0, Math.PI * 2),
    tiltSpeed: rand(0.05, 0.13) * (circle ? 0.7 : 1),
    wobble: rand(0, Math.PI * 2),
    wobbleSpeed: rand(0.04, 0.09),
    flutter: rand(0.6, 1.7) * (ribbon ? 1.3 : 1),
    age: 0,
    life: life * rand(0.8, 1.2),
    still: false,
  };
}

function launch(job: Job, c: Context, shapes: ResolvedShape[], volley: Volley): (scene: Scene) => Particle[] {
  return (scene) => {
    const paints = volley.paints ?? c.paints;
    const S = scene.scale;
    const out: Particle[] = [];
    for (let i = 0; i < volley.count; i++) {
      const shape = pick(shapes);
      const size = rand(8, 13) * volley.scalar * Math.max(0.75, S);
      if (volley.rain) {
        const a = rad(volley.angle + rand(-volley.spread / 2, volley.spread / 2));
        const speed = volley.velocity * rand(0.5, 1.2);
        out.push(makeParticle(job, shape, pick(paints), rand(-20, scene.width + 20), rand(-60, -10), Math.cos(a) * speed, -Math.sin(a) * speed, volley.gravity, volley.decay, size, volley.life));
        continue;
      }
      const a = rad(volley.angle + rand(-volley.spread / 2, volley.spread / 2));
      const speed = volley.velocity * rand(0.55, 1);
      let x = volley.x;
      let y = volley.y;
      // From an element: start at its edge along the launch direction, not under it.
      if (c.originBox && volley.spread >= 300) {
        x += Math.cos(a) * c.originBox.w * 0.5;
        y -= Math.sin(a) * c.originBox.h * 0.5;
      } else if (c.originBox) {
        x += rand(-c.originBox.w, c.originBox.w) * 0.4;
        y -= c.originBox.h * 0.3;
      }
      out.push(makeParticle(job, shape, pick(paints), x, y, Math.cos(a) * speed, -Math.sin(a) * speed, volley.gravity, volley.decay, size, volley.life));
    }
    return out;
  };
}

function stickers(job: Job, c: Context, shapes: ResolvedShape[]): (scene: Scene) => Particle[] {
  return (scene) => {
    const center = c.origin ?? { x: scene.width / 2, y: scene.height / 2 };
    const rx = c.originBox ? c.originBox.w / 2 + 22 : 56;
    const ry = c.originBox ? c.originBox.h / 2 + 18 : 44;
    const n = 7;
    const offset = rand(0, Math.PI * 2);
    // Built-in pieces only: ribbons read as motion lines when they stand still.
    const still = shapes.filter((s) => s.kind !== "ribbon");
    return Array.from({ length: n }, (_, i) => {
      const a = offset + (i / n) * Math.PI * 2 + rand(-0.18, 0.18);
      const p = makeParticle(job, pick(still.length ? still : shapes), c.paints[i % c.paints.length]!, center.x + Math.cos(a) * rx, center.y + Math.sin(a) * ry, 0, 0, 0, 1, rand(9, 13) * (c.opts.scalar ?? 1), 1100);
      p.life = 1100;
      p.still = true;
      p.tilt = 0;
      return p;
    });
  };
}

function originPoint(origin: ConfettiOrigin | undefined, scene: Scene): { point: { x: number; y: number } | null; box: { w: number; h: number } | null } {
  if (!origin) return { point: null, box: null };
  const frame = scene.rect();
  if (isElementOrigin(origin)) {
    const el = resolveElement(origin);
    if (!el) return { point: null, box: null };
    const r = el.getBoundingClientRect();
    return { point: { x: r.left + r.width / 2 - frame.left, y: r.top + r.height / 2 - frame.top }, box: { w: r.width, h: r.height } };
  }
  if ("clientX" in origin) return { point: { x: origin.clientX - frame.left, y: origin.clientY - frame.top }, box: null };
  return { point: { x: origin.x * scene.width, y: origin.y * scene.height }, box: null };
}

/**
 * Fire confetti. Resolves when the last piece has faded (immediately when
 * motion is off or there is no DOM). Safe to call on the server: it does
 * nothing there.
 *
 * ```ts
 * await confetti({ preset: "cannons", announce: "Order placed" });
 * confetti({ preset: "pop", origin: event });
 * ```
 */
export function confetti(rawOptions: ConfettiOptions = {}): Promise<void> {
  if (!isBrowser()) return Promise.resolve();
  const options = usableOptions(rawOptions);
  const container = resolveElement(options.container ?? null);
  const originEl = isElementOrigin(options.origin) ? resolveElement(options.origin) : null;
  const scope = originEl ?? container ?? document.body ?? document.documentElement;
  if (options.announce) speak(options.announce);
  const motion = options.motion ?? confettiMotion(scope);
  if (motion === "off" || options.signal?.aborted || options.particleCount === 0) return Promise.resolve();

  const scene = sceneFor(container, options.zIndex);
  if (!scene) return Promise.resolve();

  return new Promise<void>((resolve) => {
    const job: Job = { alive: 0, pending: 0, done: false, resolve };
    const preset = options.preset ?? "burst";
    const { point, box } = originPoint(options.origin, scene);
    const c: Context = { scene, origin: point, originBox: box, opts: options, paints: resolvePaints(scope, options.colors) };
    const shapes = (options.shapes?.length ? options.shapes : DEFAULT_SHAPES).map(resolveShape);
    if (options.signal) {
      job.signal = options.signal;
      job.onAbort = () => scene.kill(job);
      options.signal.addEventListener("abort", job.onAbort, { once: true });
    }
    const plan: Spawn[] =
      motion === "reduced"
        ? [{ at: scene.time, job, make: stickers(job, c, shapes) }]
        : volleys(preset, c).map((v) => ({ at: scene.time + v.at, job, make: launch(job, c, shapes, v) }));
    job.pending = plan.length;
    scene.spawns.push(...plan);
    scene.start();
  });
}

/** Clear every piece on screen (or in one container) and resolve their promises. */
confetti.reset = (container?: Element | React.RefObject<Element | null> | null) => {
  if (!isBrowser()) return;
  if (container !== undefined) {
    const el = resolveElement(container);
    scenes.get(el ?? FULLSCREEN)?.destroy();
    return;
  }
  for (const scene of [...scenes.values()]) scene.destroy();
};

// ---------------------------------------------------------------------------
// React

/**
 * A stable `fire(options)` function with your defaults baked in. Containers
 * that unmount take their confetti with them; full-screen confetti plays out.
 *
 * ```tsx
 * const fire = useConfetti({ preset: "cannons" });
 * onSuccess: () => fire({ announce: "Order placed" })
 * ```
 */
export function useConfetti(defaults?: ConfettiOptions): (options?: ConfettiOptions) => Promise<void> {
  const ref = React.useRef(defaults);
  React.useEffect(() => {
    ref.current = defaults;
  });
  return React.useCallback((options?: ConfettiOptions) => confetti({ ...ref.current, ...options }), []);
}

export interface ConfettiProps extends ConfettiOptions, Omit<React.ComponentProps<"span">, "color" | "children"> {
  /**
   * Fires when this becomes truthy or changes to a new truthy value: pass a
   * boolean, or a counter you increment. Truthy on mount fires on mount.
   */
  fire?: boolean | number | string | null;
  /** Called when the last piece has faded. */
  onComplete?: () => void;
}

/**
 * Declarative confetti. Renders an invisible marker: the motion tier and the
 * theme colours are read from where you place it, so a light panel inside a
 * dark page gets light-theme confetti.
 */
export function Confetti({
  fire,
  onComplete,
  preset,
  origin,
  particleCount,
  spread,
  angle,
  velocity,
  gravity,
  decay,
  duration,
  scalar,
  shapes,
  colors,
  zIndex,
  container,
  announce,
  motion,
  signal,
  className,
  ...props
}: ConfettiProps) {
  const marker = React.useRef<HTMLSpanElement>(null);
  // Playing from the render that sees a new truthy `fire` until the burst settles.
  const [playing, setPlaying] = React.useState(Boolean(fire));
  const [prevFire, setPrevFire] = React.useState(fire);
  if (fire !== prevFire) {
    setPrevFire(fire);
    if (fire) setPlaying(true);
  }
  const latest = React.useRef<ConfettiOptions & { onComplete?: () => void }>({});
  React.useLayoutEffect(() => {
    latest.current = { preset, origin, particleCount, spread, angle, velocity, gravity, decay, duration, scalar, shapes, colors, zIndex, container, announce, motion, signal, onComplete };
  });

  // Each burst has a number: only the latest one settles the state, and nothing settles after unmount.
  const runs = React.useRef(0);
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  React.useEffect(() => {
    if (!fire) return;
    const run = ++runs.current;
    const { onComplete: done, ...opts } = latest.current;
    const controller = new AbortController();
    if (opts.signal) opts.signal.addEventListener("abort", () => controller.abort(), { once: true });
    // Read the theme and motion tier from where the marker sits.
    const scopeEl = marker.current?.parentElement ?? undefined;
    const resolved: ConfettiOptions = { ...opts, signal: controller.signal };
    if (!opts.motion && scopeEl) resolved.motion = confettiMotion(scopeEl);
    let stopped = false;
    confettiFrom(scopeEl ?? null, resolved).then(() => {
      if (!mounted.current || runs.current !== run) return;
      setPlaying(false);
      // A contained burst stopped by `fire` going falsy is cut short: idle, but not complete.
      if (!stopped) done?.();
    });
    return () => {
      // Only a contained burst stops with `fire`; full-screen confetti plays out, then completes.
      if (opts.container) {
        stopped = true;
        controller.abort();
      }
    };
  }, [fire]);

  return <span ref={marker} data-slot="confetti" data-state={playing ? "playing" : "idle"} aria-hidden="true" hidden className={className} {...props} />;
}

/** confetti() with the theme read from a given element when nothing else names one. */
function confettiFrom(scope: Element | null, options: ConfettiOptions): Promise<void> {
  if (!scope || options.colors || isElementOrigin(options.origin) || options.container) return confetti(options);
  return confetti({ ...options, colors: themeColors(scope) });
}

/** The default palette resolved at an element: use it to fire elsewhere in another element's colours. */
export function themeColors(scope: Element): string[] {
  if (!isBrowser()) return [];
  return resolvePaints(scope, undefined).map((p) => p.front);
}
