"use client";

import * as React from "react";
import { announce as speak } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Button } from "./button.tsx";
import { confetti, confettiMotion, type ConfettiMotion, type ConfettiShape } from "./confetti.tsx";
import { CopyButton } from "./copy-button.tsx";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "./dialog.tsx";
import { createSequenceMatcher, isModifierKey, isTypingTarget, type SequenceMatcher } from "./keyboard-shortcuts.tsx";

/*
 * Easter eggs: a secret key sequence (the Konami code by default) that plays
 * something on the page. Detection reuses the sequence matcher behind
 * useHotkey; the effects reuse confetti() and Dialog. Everything an effect
 * changes on the page (CSS variables, animations, timers) is put back when it
 * ends, when it is stopped, or when the component unmounts.
 */

// ---------------------------------------------------------------------------
// Sequences

/** ↑ ↑ ↓ ↓ ← → ← → B A */
export const KONAMI: readonly string[] = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

/** A swipe or a tap on a touch screen. */
export type SwipeStep = "up" | "down" | "left" | "right" | "tap";

/** The Konami code for phones: swipe up up down down left right left right, then tap tap. */
export const KONAMI_TOUCH: readonly SwipeStep[] = ["up", "up", "down", "down", "left", "right", "left", "right", "tap", "tap"];

/**
 * Keys by `event.key`. An array of key names, a string of keys separated by
 * spaces ("ArrowUp ArrowUp b a"), or a word typed letter by letter ("kairos").
 * Arrows can also be written ↑ ↓ ← → or up/down/left/right; letters ignore case.
 */
export type KeySequence = string | readonly string[];

const ALIASES: Record<string, string> = {
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
  "↑": "arrowup",
  "↓": "arrowdown",
  "←": "arrowleft",
  "→": "arrowright",
  space: " ",
  spacebar: " ",
  esc: "escape",
  return: "enter",
};

/** One key name, normalised for comparison: lower case, aliases resolved. */
export function normalizeKey(key: string): string {
  const lower = key.toLowerCase();
  return ALIASES[lower] ?? lower;
}

/** Split a sequence into normalised steps. */
export function parseSequence(sequence: KeySequence): string[] {
  const raw = typeof sequence === "string" ? (/\s/.test(sequence.trim()) ? sequence.trim().split(/\s+/) : Array.from(sequence.trim())) : [...sequence];
  return raw.filter((k) => k.length > 0).map(normalizeKey);
}

const SWIPE_OF: Record<string, SwipeStep> = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right" };

/** The touch version of a key sequence: arrows become swipes, any other key a tap. */
export function swipesFor(sequence: KeySequence): SwipeStep[] {
  return parseSequence(sequence).map((k) => SWIPE_OF[k] ?? "tap");
}

// ---------------------------------------------------------------------------
// Detection

const isBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";

type Target = Element | React.RefObject<Element | null> | null | undefined;
function resolveTarget(target: Target): Element | null {
  if (!target) return null;
  if (isBrowser() && target instanceof Element) return target;
  if (typeof target === "object" && "current" in target) return target.current ?? null;
  return null;
}

export type KeySequenceSource = "keyboard" | "touch" | "feed";

export interface KeySequenceOptions {
  /** Default true. */
  enabled?: boolean;
  /** Longest pause between two steps, in ms, before the sequence starts over. Default 1500; 0 for none. */
  timeout?: number;
  /** Also count keys typed into inputs, textareas, selects and contenteditable. Default false. */
  allowInInputs?: boolean;
  /** Stop listening after the first match. */
  once?: boolean;
  /** Listen inside this element (keys while focus is within it, touches on it). Default: the whole document. */
  target?: Target;
  /**
   * Also listen for swipes and taps on touch screens. `true` derives them from
   * the key sequence (arrows become swipes, other keys taps: the Konami code
   * becomes ↑ ↑ ↓ ↓ ← → ← → tap tap); or pass your own steps. Default false.
   */
  touch?: boolean | readonly SwipeStep[];
  /** Called when the number of matched steps changes, including back to 0. */
  onProgress?: (step: number, total: number) => void;
}

export interface KeySequenceState {
  /** Steps matched so far. */
  progress: number;
  /** Steps in the key sequence. */
  total: number;
  /** Times the sequence has matched. */
  count: number;
  /** Feed one key by name, e.g. from on-screen buttons: feed("ArrowUp"), feed("b"). */
  feed: (key: string) => void;
  /** Forget the steps typed so far. */
  reset: () => void;
}

const CONTROLS = "button, a[href], input, select, textarea, label, summary, [role=button], [role=link], [contenteditable]";
function onControl(target: EventTarget | null): boolean {
  return typeof Element !== "undefined" && target instanceof Element && target.closest(CONTROLS) !== null;
}

const SWIPE_MIN = 30;
const TAP_MAX_MS = 400;

/**
 * Detect a secret key sequence anywhere on the page (or inside one element).
 * Wrong keys do not always start over: ↑ ↑ ↑ ↓ … still matches the Konami
 * code. Modifier keys and shortcuts (⌘, Ctrl, Alt) are ignored, and so is
 * typing in fields unless you allow it. Safe during server rendering.
 *
 * ```tsx
 * useKeySequence(KONAMI, () => unlock());
 * useKeySequence("kairos", () => setDebug(true), { once: true });
 * ```
 */
export function useKeySequence(
  sequence: KeySequence = KONAMI,
  onMatch?: (source: KeySequenceSource) => void,
  options: KeySequenceOptions = {},
): KeySequenceState {
  const { enabled = true, timeout = 1500, allowInInputs = false, once = false, target, touch = false, onProgress } = options;
  // Sequences and swipe lists are often inline arrays: keyed by their content, so the listeners
  // below are set up again only when the steps really change.
  const stepsKey = JSON.stringify(parseSequence(sequence));
  const steps = React.useMemo(() => JSON.parse(stepsKey) as string[], [stepsKey]);
  const touchKey = JSON.stringify(touch);
  const swipes = React.useMemo<readonly SwipeStep[] | null>(() => {
    const t = JSON.parse(touchKey) as boolean | SwipeStep[];
    return t === true ? swipesFor(steps) : t ? t : null;
  }, [touchKey, steps]);

  const [progress, setProgress] = React.useState(0);
  const [count, setCount] = React.useState(0);
  const latest = React.useRef({ onMatch, onProgress });
  React.useLayoutEffect(() => {
    latest.current = { onMatch, onProgress };
  });
  const keysRef = React.useRef<SequenceMatcher<string> | null>(null);
  const handleRef = React.useRef<((r: { progress: number; matched: boolean }, total: number, source: KeySequenceSource) => void) | null>(null);
  const resetRef = React.useRef<(() => void) | null>(null);
  const doneRef = React.useRef(false);

  React.useEffect(() => {
    if (!enabled || !isBrowser() || steps.length === 0 || (once && doneRef.current)) return;
    const keys = createSequenceMatcher<string, string>(steps, (input, step) => input === step, { timeout });
    const taps = swipes?.length ? createSequenceMatcher<SwipeStep, SwipeStep>(swipes, (input, step) => input === step, { timeout }) : null;
    keysRef.current = keys;
    let shown = 0;
    let idle: ReturnType<typeof setTimeout> | undefined;
    let detached = false;
    const show = (value: number, total: number) => {
      if (value === shown) return;
      shown = value;
      setProgress(value);
      latest.current.onProgress?.(value, total);
    };
    const handle = (r: { progress: number; matched: boolean }, total: number, source: KeySequenceSource) => {
      if (detached) return;
      clearTimeout(idle);
      if (r.matched) {
        show(total, total);
        show(0, total);
        keys.reset();
        taps?.reset();
        setCount((c) => c + 1);
        if (once) {
          doneRef.current = true;
          detach();
        }
        latest.current.onMatch?.(source);
        return;
      }
      show(r.progress, total);
      // The matcher starts over on the next step after a pause; clear the visible progress too.
      if (r.progress > 0 && timeout > 0) {
        idle = setTimeout(() => {
          keys.reset();
          taps?.reset();
          show(0, total);
        }, timeout);
      }
    };
    handleRef.current = handle;
    // reset() forgets the steps in every matcher and in the progress shown, so the next key counts from 1.
    const resetAll = () => {
      clearTimeout(idle);
      keys.reset();
      taps?.reset();
      show(0, steps.length);
    };
    resetRef.current = resetAll;

    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || isModifierKey(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
      if (!allowInInputs && isTypingTarget(event.target)) return;
      // Enter and Space on a focused button press it (an on-screen pad may feed() the step): not a step themselves.
      const key = normalizeKey(event.key);
      if ((key === "enter" || key === " ") && !steps.includes(key) && onControl(event.target)) return;
      const r = keys.push(key);
      if (r.matched) event.preventDefault();
      handle(r, steps.length, "keyboard");
    };

    let start: { x: number; y: number; t: number } | null = null;
    let last: { x: number; y: number } | null = null;
    const onTouchStart = (event: TouchEvent) => {
      const t = event.changedTouches?.[0];
      // A tap on a control is a press of that control, not a step.
      if (!t || (event.touches && event.touches.length > 1) || onControl(event.target)) {
        start = null;
        return;
      }
      start = { x: t.clientX, y: t.clientY, t: Date.now() };
      last = { x: t.clientX, y: t.clientY };
    };
    const onTouchMove = (event: TouchEvent) => {
      const t = event.changedTouches?.[0];
      if (t) last = { x: t.clientX, y: t.clientY };
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (!start || !taps || !swipes) return;
      // touchcancel (the browser took over to scroll) has no end point: use the last move.
      const t = event.type === "touchcancel" ? null : event.changedTouches?.[0];
      const end = t ? { x: t.clientX, y: t.clientY } : last;
      const from = start;
      start = null;
      if (!end) return;
      const dx = end.x - from.x;
      const dy = end.y - from.y;
      let step: SwipeStep | null = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) >= SWIPE_MIN) step = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
      else if (event.type === "touchend" && Date.now() - from.t <= TAP_MAX_MS) step = "tap";
      if (step) handle(taps.push(step), swipes.length, "touch");
    };

    const host: EventTarget = resolveTarget(target) ?? window;
    const passive = { passive: true } as const;
    host.addEventListener("keydown", onKey as EventListener);
    if (taps) {
      host.addEventListener("touchstart", onTouchStart as EventListener, passive);
      host.addEventListener("touchmove", onTouchMove as EventListener, passive);
      host.addEventListener("touchend", onTouchEnd as EventListener, passive);
      host.addEventListener("touchcancel", onTouchEnd as EventListener, passive);
    }
    function detach() {
      detached = true;
      clearTimeout(idle);
      host.removeEventListener("keydown", onKey as EventListener);
      host.removeEventListener("touchstart", onTouchStart as EventListener);
      host.removeEventListener("touchmove", onTouchMove as EventListener);
      host.removeEventListener("touchend", onTouchEnd as EventListener);
      host.removeEventListener("touchcancel", onTouchEnd as EventListener);
    }
    return () => {
      detach();
      if (keysRef.current === keys) keysRef.current = null;
      if (handleRef.current === handle) handleRef.current = null;
      if (resetRef.current === resetAll) resetRef.current = null;
    };
  }, [steps, swipes, enabled, timeout, allowInInputs, once, target]);

  const feed = React.useCallback(
    (key: string) => {
      const keys = keysRef.current;
      const handle = handleRef.current;
      if (!keys || !handle) return;
      handle(keys.push(normalizeKey(key)), steps.length, "feed");
    },
    [steps],
  );
  const reset = React.useCallback(() => {
    if (resetRef.current) resetRef.current();
    else setProgress(0);
  }, []);

  return { progress, total: steps.length, count, feed, reset };
}

// ---------------------------------------------------------------------------
// Effects

function later(fn: () => void, ms: number, signal: AbortSignal) {
  const id = setTimeout(fn, ms);
  signal.addEventListener("abort", () => clearTimeout(id), { once: true });
}

/** Light or dark? Read through a 1px canvas so any CSS colour works (oklch, names, hex). Null when it cannot tell. */
function isLightColor(color: string): boolean | null {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
    const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) > 0.3;
  } catch {
    return null;
  }
}

/** The colours a party rotates through. Tokens bring their own -foreground; raw colours get ink or paper text. */
const PARTY_COLORS = ["highlight", "sun", "ai", "primary"] as const;
/** The tokens a party repaints, each with its foreground. */
const PARTY_ROLES = ["primary", "highlight", "sun"] as const;
const PARTY_VARS = [...PARTY_ROLES.flatMap((r) => [`--${r}`, `--${r}-foreground`]), "--ring"];

function partyPalette(el: Element, colors: readonly string[]): { bg: string; fg: string }[] {
  const style = getComputedStyle(el);
  const read = (name: string) => style.getPropertyValue(`--${name}`).trim();
  const ink = read("ink") || "black";
  const paper = read("ink-foreground") || "white";
  return colors
    .map((color) => {
      const token = /^[a-z][\w-]*$/i.test(color) ? read(color) : "";
      const bg = token || color;
      const fg = (token && read(`${color}-foreground`)) || (isLightColor(bg) === false ? paper : ink);
      return { bg, fg };
    })
    .filter((p, i, all) => p.bg && all.findIndex((q) => q.bg === p.bg) === i);
}

const parties = new WeakMap<Element, () => void>();
const WIGGLERS = [
  "[data-slot=button]",
  "[data-slot=badge]",
  "[data-slot=avatar]",
  "[data-slot=kbd]",
  "[data-slot=card]",
  "[data-slot=emoji]",
  "[data-party-wiggle]",
  "h1",
  "h2",
  "h3",
  "img",
].join(",");

export interface PartyModeOptions {
  /** Where the party happens. Default: the whole page (the root element). */
  target?: Target;
  /** How long it lasts, in ms. Default 6000. */
  duration?: number;
  /** Token names ("highlight", "sun", "ai") or CSS colours the palette rotates through. Default highlight, sun, ai, primary. */
  colors?: readonly string[];
  /** Small confetti pops from the elements that wiggle. Default true. */
  pops?: boolean;
  /** Override the motion tier read from data-motion and the OS. */
  motion?: ConfettiMotion;
  /** Stops the party early and restores the page. */
  signal?: AbortSignal;
}

/**
 * Party mode on the page or one element: the pink, sun and primary tokens
 * rotate through a palette, buttons, badges, cards and headings do a small
 * spring wiggle, and a few confetti pops go off, for `duration` ms. Then
 * every variable and animation is put back exactly as it was. Reduced motion
 * swaps the palette once and holds it, with no movement; motion off does
 * nothing. Resolves when the page is restored.
 */
export function partyMode(options: PartyModeOptions = {}): Promise<void> {
  if (!isBrowser()) return Promise.resolve();
  const el = (resolveTarget(options.target) ?? document.documentElement) as HTMLElement;
  const tier = options.motion ?? confettiMotion(el);
  if (tier === "off" || options.signal?.aborted) return Promise.resolve();
  // A second party on the same element replaces the first, which restores before we read.
  parties.get(el)?.();

  const duration = options.duration ?? 6000;
  const palette = partyPalette(el, options.colors?.length ? options.colors : PARTY_COLORS);
  const saved = PARTY_VARS.map((name) => [name, el.style.getPropertyValue(name), el.style.getPropertyPriority(name)] as const);
  const savedAttr = el.getAttribute("data-party");
  el.setAttribute("data-party", tier);

  const paint = (turn: number) => {
    if (!palette.length) return;
    PARTY_ROLES.forEach((role, i) => {
      const p = palette[(turn + i) % palette.length]!;
      el.style.setProperty(`--${role}`, p.bg);
      el.style.setProperty(`--${role}-foreground`, p.fg);
      if (role === "primary") el.style.setProperty("--ring", p.bg);
    });
  };

  const timers: ReturnType<typeof setTimeout>[] = [];
  const animations: Animation[] = [];
  const pops = new AbortController();
  let turn = 1;
  paint(turn);

  if (tier === "full") {
    // Skip the turns that would land back on the page's own palette.
    timers.push(setInterval(() => paint((turn = turn + 1 + (palette.length > 1 && (turn + 1) % palette.length === 0 ? 1 : 0))), 560));
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const host = el === document.documentElement ? document.body : el;
    const spring = getComputedStyle(el).getPropertyValue("--ease-spring-bouncy").trim() || "ease-in-out";
    const dancers = Array.from(host.querySelectorAll<HTMLElement>(WIGGLERS))
      .filter((d) => {
        if (d.closest("[data-party-ignore]")) return false;
        const r = d.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw;
      })
      .slice(0, 48);
    if (dancers.length === 0 && el !== document.documentElement) dancers.push(el);
    dancers.forEach((d, i) => {
      if (typeof d.animate !== "function") return;
      const w = d.getBoundingClientRect().width || 100;
      // Small things wiggle more than big ones: a card tilts a degree, a badge four.
      const a = Math.min(5, Math.max(0.8, 160 / w));
      const lift = w < 240 ? -3 : 0;
      animations.push(
        d.animate(
          [
            { rotate: "0deg", translate: "0 0" },
            { rotate: `${-a}deg`, translate: `0 ${lift}px`, offset: 0.3 },
            { rotate: `${a * 0.7}deg`, translate: "0 0", offset: 0.65 },
            { rotate: "0deg", translate: "0 0" },
          ],
          { duration: 900, delay: (i * 70) % 900, iterations: Math.max(1, Math.floor(duration / 1300)), easing: spring },
        ),
      );
    });
    if (options.pops !== false && dancers.length) {
      timers.push(
        setInterval(() => {
          const d = dancers[Math.floor(Math.random() * dancers.length)]!;
          void confetti({ preset: "pop", origin: d, particleCount: 14, motion: "full", signal: pops.signal });
        }, 700),
      );
    }
  }

  return new Promise<void>((resolve) => {
    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      timers.forEach((t) => clearTimeout(t));
      timers.forEach((t) => clearInterval(t));
      animations.forEach((a) => a.cancel());
      pops.abort();
      for (const [name, value, priority] of saved) {
        if (value) el.style.setProperty(name, value, priority);
        else el.style.removeProperty(name);
      }
      if (savedAttr === null) el.removeAttribute("data-party");
      else el.setAttribute("data-party", savedAttr);
      if (el.getAttribute("style") === "") el.removeAttribute("style");
      if (parties.get(el) === stop) parties.delete(el);
      resolve();
    };
    parties.set(el, stop);
    timers.push(setTimeout(stop, duration));
    options.signal?.addEventListener("abort", stop, { once: true });
  });
}

// ---------------------------------------------------------------------------
// SecretCode

export type SecretCodeEffect = "celebration" | "party" | "rain" | "takeover" | "custom";

export interface SecretCodeTakeover {
  /** Small line above the title. Default "Secret code unlocked". */
  eyebrow?: React.ReactNode;
  /** The big message. Default "You found it". */
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** A code to copy, e.g. a promo code. Shown as a ticket with a copy button. */
  code?: string;
  /** Spoken before the code. Default "Your code". */
  codeLabel?: string;
  /** Your call to action, e.g. `<Button asChild><a href="/shop">Use it now</a></Button>`. */
  action?: React.ReactNode;
  /** Label of the button that closes it. Default "Back to the page". */
  closeLabel?: string;
  /** Name of the copy button. Default "Copy code". */
  copyLabel?: string;
  /** Hint under the takeover. Default "Press Esc or click anywhere to close". */
  closeHint?: React.ReactNode;
}

export interface SecretCodeState extends KeySequenceState {
  /** True once the code has been entered (until reset). */
  unlocked: boolean;
  /** Play the effects as if the code had been entered. */
  trigger: () => void;
}

export interface SecretCodeMatch {
  source: KeySequenceSource | "trigger";
  /** Times it has matched, this one included. */
  count: number;
}

/** Calls the render-prop children in their own component: trigger and reset are for handlers, never for render. */
function RenderSecretCodeChildren({ render, state }: { render: (state: SecretCodeState) => React.ReactNode; state: SecretCodeState }) {
  return render(state);
}

export interface SecretCodeProps
  extends Omit<React.ComponentProps<"div">, "children" | "onProgress">,
    Pick<KeySequenceOptions, "enabled" | "timeout" | "allowInInputs" | "once" | "touch"> {
  /** The code. Default the Konami code ↑ ↑ ↓ ↓ ← → ← → B A. */
  sequence?: KeySequence;
  /** What plays: one effect or several together. Default "celebration". */
  effect?: SecretCodeEffect | readonly SecretCodeEffect[];
  /** Hear keys on the whole document (default) or only while focus is inside this component ("self"). Party mode follows the same scope. */
  scope?: "document" | "self";
  /** How long party and rain last, in ms. Default 6000 for party, 4000 for rain. */
  duration?: number;
  /** Token names or CSS colours for confetti, rain and the party palette. */
  colors?: readonly string[];
  /** Confetti shapes for celebration and rain: built-ins, SVG paths or { text: "🎉" }. Rain defaults to emoji. */
  shapes?: readonly ConfettiShape[];
  /** Spoken to screen readers on unlock. Default "Secret code unlocked". */
  message?: string;
  /** Title, text, code and action of the "takeover" effect. */
  takeover?: SecretCodeTakeover;
  /** A sound to play on unlock: a URL or your own function. Off by default. */
  sound?: string | (() => void);
  onMatch?: (match: SecretCodeMatch) => void;
  /** Called as steps are matched, for your own hints. */
  onProgress?: (step: number, total: number) => void;
  /** Show small dots that fill as the code is typed. Default false. */
  hint?: boolean;
  /** Override the motion tier read from data-motion and the OS. */
  motion?: ConfettiMotion;
  /** Content, or a function of the state for custom effects: `{({ unlocked }) => unlocked && <DebugPanel />}`. */
  children?: React.ReactNode | ((state: SecretCodeState) => React.ReactNode);
}

const RAIN_SHAPES: readonly ConfettiShape[] = [{ text: "🎉" }, { text: "✨" }, { text: "💖" }, { text: "⭐" }];

/**
 * A secret code that plays something when entered: confetti, a party, emoji
 * rain, a full-screen reveal with a promo code, or anything you render. The
 * Konami code by default, on the keyboard and (with `touch`) as swipes.
 */
export function SecretCode({
  sequence = KONAMI,
  effect = "celebration",
  scope = "document",
  duration,
  colors,
  shapes,
  message = "Secret code unlocked",
  takeover,
  sound,
  onMatch,
  onProgress,
  hint = false,
  motion,
  enabled,
  timeout,
  allowInInputs,
  once,
  touch,
  className,
  children,
  ...props
}: SecretCodeProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [unlocked, setUnlocked] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [tier, setTier] = React.useState<ConfettiMotion>("full");
  const run = React.useRef<AbortController | null>(null);
  const plays = React.useRef(0);
  const returnFocus = React.useRef<HTMLElement | null>(null);
  // Keyed by the names, so an inline array doesn't make a new list every render.
  const effectKey = typeof effect === "string" ? effect : effect.join(" ");
  const effects = React.useMemo(() => effectKey.split(" ").filter(Boolean) as SecretCodeEffect[], [effectKey]);
  const latest = React.useRef({ effects, scope, duration, colors, shapes, message, sound, onMatch, motion });
  React.useLayoutEffect(() => {
    latest.current = { effects, scope, duration, colors, shapes, message, sound, onMatch, motion };
  });

  const play = React.useCallback((source: SecretCodeMatch["source"]) => {
    const o = latest.current;
    run.current?.abort();
    const controller = new AbortController();
    run.current = controller;
    const signal = controller.signal;
    const root = rootRef.current;
    const level = o.motion ?? confettiMotion(root);
    setTier(level);
    if (o.message) speak(o.message);
    if (typeof o.sound === "function") o.sound();
    else if (o.sound && typeof Audio !== "undefined") {
      // Played from the key press, a user gesture, so browsers allow it.
      void new Audio(o.sound).play().catch(() => {});
    }
    if (level !== "off") {
      const base = { colors: o.colors, motion: level, signal };
      if (o.effects.includes("celebration")) {
        void confetti({ ...base, shapes: o.shapes, preset: "cannons" });
        if (level === "full") later(() => void confetti({ ...base, shapes: o.shapes, preset: "fireworks" }), 420, signal);
      }
      if (o.effects.includes("rain")) {
        const length = o.duration ?? 4000;
        const showers = level === "full" ? Math.max(1, Math.round(length / 1500)) : 1;
        for (let i = 0; i < showers; i++) {
          later(() => void confetti({ ...base, shapes: o.shapes?.length ? o.shapes : RAIN_SHAPES, preset: "shower", scalar: 1.5, particleCount: 48 }), i * 1500, signal);
        }
      }
      if (o.effects.includes("party")) {
        void partyMode({ target: o.scope === "self" ? root : null, duration: o.duration, colors: o.colors, motion: level, signal });
      }
    }
    if (o.effects.includes("takeover")) {
      // There is no trigger to return to: remember where focus was.
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
    }
    plays.current += 1;
    setUnlocked(true);
    o.onMatch?.({ source, count: plays.current });
  }, []);

  React.useEffect(() => () => run.current?.abort(), []);

  const detection = useKeySequence(sequence, play, {
    enabled,
    timeout,
    allowInInputs,
    once,
    touch,
    onProgress,
    target: scope === "self" ? rootRef : undefined,
  });

  const trigger = React.useCallback(() => play("trigger"), [play]);
  const { reset: resetDetection } = detection;
  const reset = React.useCallback(() => {
    resetDetection();
    run.current?.abort();
    setUnlocked(false);
    // The takeover belongs to the unlock: reset closes it (focus goes back where it was).
    setOpen(false);
  }, [resetDetection]);
  const state: SecretCodeState = { ...detection, unlocked, trigger, reset };

  return (
    <div
      ref={rootRef}
      data-slot="secret-code"
      data-state={unlocked ? "unlocked" : "idle"}
      data-progress={detection.progress}
      className={cn("contents", className)}
      {...props}
    >
      {hint ? <SecretCodeHint progress={detection.progress} total={detection.total} /> : null}
      {typeof children === "function" ? <RenderSecretCodeChildren render={children} state={state} /> : children}
      {effects.includes("takeover") ? <SecretCodeTakeoverDialog open={open} onOpenChange={setOpen} tier={tier} returnFocus={returnFocus} {...takeover} /> : null}
    </div>
  );
}

/** Alias of SecretCode: it already defaults to the Konami code. */
export const KonamiCode = SecretCode;

/** Dots that fill as the code is typed. Decorative: hidden from assistive tech. */
export function SecretCodeHint({ progress, total, className, ...props }: React.ComponentProps<"span"> & { progress: number; total: number }) {
  return (
    <span data-slot="secret-code-hint" aria-hidden="true" className={cn("inline-flex items-center gap-1 align-middle", className)} {...props}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          data-slot="secret-code-dot"
          data-state={i < progress ? "on" : "off"}
          className={cn(
            "size-1.5 rounded-full transition-[background-color,scale] motion-hover",
            i < progress ? "scale-125 bg-highlight" : "bg-foreground/25",
          )}
        />
      ))}
    </span>
  );
}

function SecretCodeTakeoverDialog({
  open,
  onOpenChange,
  tier,
  returnFocus,
  eyebrow = "Secret code unlocked",
  title = "You found it",
  description,
  code,
  codeLabel = "Your code",
  action,
  closeLabel = "Back to the page",
  copyLabel = "Copy code",
  closeHint = "Press Esc or click anywhere to close",
}: SecretCodeTakeover & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tier: ConfettiMotion;
  returnFocus: React.RefObject<HTMLElement | null>;
}) {
  // The slab opens like a curtain from the middle; reduced and off skip it.
  const reveal = React.useCallback(
    (node: HTMLDivElement | null) => {
      if (!node || tier !== "full" || typeof node.animate !== "function") return;
      const a = node.animate([{ clipPath: "inset(50% 0 50% 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 520, easing: "cubic-bezier(0.2, 0, 0, 1)" });
      return () => a.cancel();
    },
    [tier],
  );
  const snap = (step: number) => ({ animationDelay: `${120 + step * 70}ms` });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={reveal}
        data-slot="secret-code-takeover"
        // The slab is ink in both themes: its controls use the dark tokens.
        data-theme="dark"
        {...(description ? {} : { "aria-describedby": undefined })}
        className={cn(
          "m-0 h-dvh max-h-none w-full max-w-none rounded-none border-0 bg-ink p-6 text-ink-foreground shadow-none sm:p-10",
          "flex flex-col items-center justify-center gap-6 overflow-hidden text-center",
          "data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out",
        )}
        onCloseAutoFocus={(event) => {
          const back = returnFocus.current;
          if (back?.isConnected) {
            event.preventDefault();
            back.focus({ preventScroll: true });
          }
        }}
        onClick={(event) => {
          if (!(event.target as Element).closest("button, a, input, [data-slot=secret-code-ticket]")) onOpenChange(false);
        }}
      >
        <span aria-hidden="true" data-slot="secret-code-marks" className="pointer-events-none absolute inset-0">
          <span className="absolute -top-2 left-[8%] h-14 w-28 animate-snap-in rounded-b-full bg-sun sm:h-20 sm:w-40" style={snap(0)} />
          <span className="absolute top-[14%] right-[7%] size-12 rotate-12 animate-snap-in rounded-xl bg-ink-foreground sm:size-16 sm:rounded-2xl" style={snap(1)} />
          <span className="absolute bottom-[9%] left-[10%] size-10 animate-snap-in rounded-full bg-highlight sm:size-14" style={snap(2)} />
          <span className="absolute -right-6 -bottom-2 h-16 w-32 animate-snap-in rounded-t-full bg-sun sm:h-24 sm:w-48" style={snap(3)} />
        </span>
        <div className="relative grid max-w-3xl justify-items-center gap-4">
          {eyebrow ? (
            <p className="animate-snap-in text-overline text-ink-foreground/70" style={snap(0)}>
              {eyebrow}
            </p>
          ) : null}
          <DialogTitle className="animate-snap-in text-heading-1 text-balance sm:text-display" style={snap(1)}>
            {title}
          </DialogTitle>
          {description ? (
            <DialogDescription className="max-w-[52ch] animate-snap-in text-body-lg text-pretty text-ink-foreground/80" style={snap(2)}>
              {description}
            </DialogDescription>
          ) : null}
        </div>
        {code ? (
          <div
            data-slot="secret-code-ticket"
            className="relative flex max-w-full animate-snap-in items-center gap-3 rounded-2xl border-2 border-dashed border-ink-foreground/40 py-2 pr-2 pl-5"
            style={snap(3)}
          >
            <span className="sr-only">{codeLabel}: </span>
            <code className="truncate font-mono text-heading-3 tabular-nums">{code}</code>
            <CopyButton value={code} label={copyLabel} className="bg-highlight text-highlight-foreground hover:bg-highlight/90 data-[state=copied]:text-highlight-foreground" />
          </div>
        ) : null}
        <div className="relative flex animate-snap-in flex-wrap items-center justify-center gap-2" style={snap(4)}>
          {action}
          <DialogClose asChild>
            <Button variant={action ? "ghost" : "primary"}>{closeLabel}</Button>
          </DialogClose>
        </div>
        <p className="relative text-caption text-ink-foreground/60">{closeHint}</p>
      </DialogContent>
    </Dialog>
  );
}
