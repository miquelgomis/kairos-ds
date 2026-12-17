/**
 * The queue behind AudioPlayer and Video playlists: which item plays, what
 * previous and next do, what happens at the end of an item (repeat off, all or
 * one) and an optional shuffled order. Pure helpers plus one hook; no media
 * element, no window access, so it is SSR safe and testable on its own.
 */
import * as React from "react";

export type RepeatMode = "off" | "all" | "one";

export const repeatModes: readonly RepeatMode[] = ["off", "all", "one"];

/** One item of a playlist. Video items add a poster and captions. */
export interface MediaPlaylistItem {
  src: string;
  title: string;
  artist?: string;
  album?: string;
  /** Square artwork (audio) or a thumbnail for the playlist row. */
  cover?: string;
  /** Seconds, shown before the file's metadata arrives. */
  duration?: number;
}

/** An index inside 0…length-1. NaN, negatives and floats are tolerated; an empty list gives 0. */
export function clampIndex(index: number | undefined, length: number): number {
  if (length <= 0) return 0;
  const n = Number.isFinite(index) ? Math.trunc(index as number) : 0;
  return Math.min(Math.max(n, 0), length - 1);
}

/** A shuffled play order (Fisher–Yates) that starts with `first`. */
export function shuffledOrder(length: number, first: number, random: () => number = Math.random): number[] {
  const rest = Array.from({ length }, (_, i) => i).filter((i) => i !== first);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [rest[i], rest[j]] = [rest[j]!, rest[i]!];
  }
  return length > 0 ? [clampIndex(first, length), ...rest] : [];
}

/**
 * The index one step away in play order, or null when there is none.
 * `repeat: "all"` wraps around; "one" and "off" stop at the ends (repeat one only
 * changes what happens when an item ends, not what next and previous do).
 */
export function stepIndex(index: number, length: number, direction: 1 | -1, repeat: RepeatMode, order?: readonly number[] | null): number | null {
  if (length <= 1) return null;
  const sequence = order && order.length === length ? order : null;
  const pos = sequence ? sequence.indexOf(index) : index;
  let to = pos + direction;
  if (to < 0 || to >= length) {
    if (repeat !== "all") return null;
    to = (to + length) % length;
  }
  return sequence ? (sequence[to] ?? null) : to;
}

/** After this many seconds, previous restarts the item instead of going back. */
export const RESTART_THRESHOLD = 3;

export interface UseMediaPlaylistOptions {
  length: number;
  /** Controlled current index. */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  repeat?: RepeatMode;
  defaultRepeat?: RepeatMode;
  onRepeatChange?: (mode: RepeatMode) => void;
  shuffle?: boolean;
  defaultShuffle?: boolean;
  onShuffleChange?: (on: boolean) => void;
}

export interface MediaPlaylist {
  index: number;
  length: number;
  repeat: RepeatMode;
  shuffle: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  /** Jump to an item (clamped). */
  select: (index: number) => void;
  /** Next in play order. Returns the new index, or null when there is none. */
  next: () => number | null;
  /** Restarts the item when more than 3 s in (or at the start of the list); otherwise goes back. */
  previous: (currentTime: number) => "restart" | number;
  /** What to do when the current item ends: play it again, move on, or stop. */
  ended: () => { action: "replay" } | { action: "advance"; index: number } | { action: "stop" };
  setRepeat: (mode: RepeatMode) => void;
  /** off → all → one → off. */
  cycleRepeat: () => void;
  setShuffle: (on: boolean) => void;
}

function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (value: T) => void) {
  const [inner, setInner] = React.useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const set = React.useCallback(
    (next: T) => {
      if (!controlled) setInner(next);
      onChange?.(next);
    },
    [controlled, onChange],
  );
  return [current, set] as const;
}

export function useMediaPlaylist(options: UseMediaPlaylistOptions): MediaPlaylist {
  const length = Math.max(0, Number.isFinite(options.length) ? Math.trunc(options.length) : 0);
  const [rawIndex, setRawIndex] = useControllable(options.index, clampIndex(options.defaultIndex, length), options.onIndexChange);
  const [repeat, setRepeat] = useControllable<RepeatMode>(options.repeat, options.defaultRepeat ?? "off", options.onRepeatChange);
  const [shuffle, setShuffleValue] = useControllable(options.shuffle, options.defaultShuffle ?? false, options.onShuffleChange);
  // The shuffled order is drawn in event handlers only (never during render), so SSR output is stable.
  const [order, setOrder] = React.useState<number[] | null>(null);
  const index = clampIndex(rawIndex, length);
  const activeOrder = shuffle && order && order.length === length ? order : null;

  const ensureOrder = () => {
    if (!shuffle) return null;
    if (activeOrder) return activeOrder;
    const fresh = shuffledOrder(length, index);
    setOrder(fresh);
    return fresh;
  };

  const select = (to: number) => {
    if (length === 0) return;
    const next = clampIndex(to, length);
    if (next !== index) setRawIndex(next);
  };

  const next = () => {
    const to = stepIndex(index, length, 1, repeat, ensureOrder());
    if (to !== null) select(to);
    return to;
  };

  const previous = (currentTime: number) => {
    if (Number.isFinite(currentTime) && currentTime > RESTART_THRESHOLD) return "restart" as const;
    const to = stepIndex(index, length, -1, repeat, ensureOrder());
    if (to === null) return "restart" as const;
    select(to);
    return to;
  };

  const ended = () => {
    if (length === 0) return { action: "stop" as const };
    if (repeat === "one") return { action: "replay" as const };
    const to = stepIndex(index, length, 1, repeat, ensureOrder());
    if (to === null) return length === 1 && repeat === "all" ? { action: "replay" as const } : { action: "stop" as const };
    select(to);
    return { action: "advance" as const, index: to };
  };

  const setShuffle = (on: boolean) => {
    setOrder(on ? shuffledOrder(length, index) : null);
    setShuffleValue(on);
  };

  const hasNext = shuffle && !activeOrder ? length > 1 : stepIndex(index, length, 1, repeat, activeOrder) !== null;
  const hasPrevious = shuffle && !activeOrder ? length > 1 : stepIndex(index, length, -1, repeat, activeOrder) !== null;

  return {
    index,
    length,
    repeat,
    shuffle,
    hasPrevious,
    hasNext,
    select,
    next,
    previous,
    ended,
    setRepeat,
    cycleRepeat: () => setRepeat(repeatModes[(repeatModes.indexOf(repeat) + 1) % repeatModes.length] ?? "off"),
    setShuffle,
  };
}

/**
 * Tells the operating system (lock screen, headphones, media keys) what plays and
 * how to move through it. No-op where the Media Session API is missing.
 */
export function setMediaSession(
  item: MediaPlaylistItem | undefined,
  handlers: { play?: () => void; pause?: () => void; previoustrack?: (() => void) | null; nexttrack?: (() => void) | null },
): () => void {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return () => {};
  const session = navigator.mediaSession;
  try {
    if (item && typeof MediaMetadata !== "undefined") {
      session.metadata = new MediaMetadata({
        title: item.title,
        artist: item.artist ?? "",
        album: item.album ?? "",
        artwork: item.cover ? [{ src: item.cover }] : [],
      });
    }
  } catch {
    // Artwork URLs the browser rejects must not break playback.
  }
  const actions = ["play", "pause", "previoustrack", "nexttrack"] as const;
  for (const action of actions) {
    try {
      session.setActionHandler(action, handlers[action] ?? null);
    } catch {
      // An action this browser does not support.
    }
  }
  return () => {
    for (const action of actions) {
      try {
        session.setActionHandler(action, null);
      } catch {
        // ignore
      }
    }
  };
}
