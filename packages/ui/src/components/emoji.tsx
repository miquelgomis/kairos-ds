"use client";

import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import {
  DEFAULT_EMOJI_PREFERENCES,
  emojiCodepoints,
  loadEmojiData,
  readEmojiPreferences,
  subscribeEmojiPreferences,
  type EmojiData,
  type EmojiItem,
  type EmojiPreferences,
} from "../lib/emoji.ts";
import { Slot } from "../lib/slot.tsx";

export * from "../lib/emoji.ts";

/**
 * The platform's colour emoji font first, so a glyph never falls back to a
 * monochrome symbol font. Override with `--font-kairos-emoji` (for a Noto or
 * Twemoji web font).
 */
export const emojiFontClass =
  "[font-family:var(--font-kairos-emoji,'Apple_Color_Emoji','Segoe_UI_Emoji','Noto_Color_Emoji','Twemoji_Mozilla',sans-serif)]";

/** An image set URL: a template with `{code}` (hex code points joined by "-", e.g. "1f44d-1f3fd") or a function. */
export type EmojiImageUrl = string | ((native: string) => string);

export function resolveEmojiImage(imageUrl: EmojiImageUrl | undefined, native: string | undefined): string | undefined {
  if (!imageUrl || !native) return undefined;
  return typeof imageUrl === "function" ? imageUrl(native) : imageUrl.replace("{code}", emojiCodepoints(native));
}

/** A custom image emoji: a company logo, a team mascot, a :shipit:. */
export interface CustomEmoji {
  /** Unique id; also its shortcode (":acme:"). */
  id: string;
  name: string;
  src: string;
  keywords?: readonly string[];
  /** More typed names besides the id. */
  shortcodes?: readonly string[];
}

export function customEmojiItems(custom: readonly CustomEmoji[] | undefined): EmojiItem[] {
  return (custom ?? []).map((c) => ({
    id: c.id,
    src: c.src,
    name: c.name,
    keywords: c.keywords ?? [],
    shortcodes: [c.id, ...(c.shortcodes ?? [])],
    category: "custom",
  }));
}

// ── Provider ─────────────────────────────────────────────────────────────

export interface EmojiContextValue {
  /** Data, or a loader. Default: the built-in Unicode/CLDR English set, loaded on first use. */
  data?: EmojiData | (() => Promise<EmojiData>);
  /** Draw emoji from an image set instead of the system font. No default: nothing is hotlinked unless you say so. */
  imageUrl?: EmojiImageUrl;
  /** Hide emoji newer than this Emoji version, which older systems draw as boxes. Default 15. */
  maxVersion?: number;
  /** localStorage key for recent, frequent and skin tone. Default "kairos-emoji". */
  storageKey?: string;
  /** Custom image emoji offered by every picker and autocomplete inside. */
  custom?: readonly CustomEmoji[];
}

const EmojiContext = React.createContext<EmojiContextValue>({});

/** Shares emoji data, an image set, the version cap and custom emoji with every emoji component inside. */
export function EmojiProvider({ children, ...value }: EmojiContextValue & { children?: React.ReactNode }) {
  const parent = React.useContext(EmojiContext);
  const { data, imageUrl, maxVersion, storageKey, custom } = value;
  const merged = React.useMemo(
    () => ({
      data: data ?? parent.data,
      imageUrl: imageUrl ?? parent.imageUrl,
      maxVersion: maxVersion ?? parent.maxVersion,
      storageKey: storageKey ?? parent.storageKey,
      custom: custom ?? parent.custom,
    }),
    [data, imageUrl, maxVersion, storageKey, custom, parent],
  );
  return <EmojiContext value={merged}>{children}</EmojiContext>;
}

export function useEmojiContext(): EmojiContextValue {
  return React.useContext(EmojiContext);
}

/** Emoji data and how loading it went: data while loaded, error when the loader failed, retry to try again. */
export interface EmojiDataState {
  data: EmojiData | null;
  /** The loader rejected, threw or resolved to something that is not emoji data. */
  error: unknown;
  status: "loading" | "ready" | "error";
  /** Runs the loader again (after an error). */
  retry: () => void;
}

function isEmojiData(value: unknown): value is EmojiData {
  return Boolean(value) && typeof value === "object" && Array.isArray((value as EmojiData).categories);
}

/**
 * Emoji data for a component, with its loading state: the prop, then the
 * provider, then the built-in set (dynamic import on first use). A failed
 * loader ends in status "error" instead of loading forever.
 */
export function useEmojiDataState(source?: EmojiData | (() => Promise<EmojiData>)): EmojiDataState {
  const context = useEmojiContext();
  const input = source ?? context.data ?? loadEmojiData;
  const [attempt, setAttempt] = React.useState(0);
  const [loaded, setLoaded] = React.useState<{ from: unknown; attempt: number; data: EmojiData | null; error: unknown } | null>(null);
  React.useEffect(() => {
    if (typeof input !== "function") return;
    let live = true;
    let pending: Promise<EmojiData>;
    try {
      pending = Promise.resolve(input());
    } catch (error) {
      pending = Promise.reject(error);
    }
    pending.then(
      (data) => {
        if (!live) return;
        if (isEmojiData(data)) setLoaded({ from: input, attempt, data, error: null });
        else setLoaded({ from: input, attempt, data: null, error: new TypeError("Emoji data loader resolved to something that is not emoji data") });
      },
      (error: unknown) => {
        if (live) setLoaded({ from: input, attempt, data: null, error: error ?? new Error("Emoji data failed to load") });
      },
    );
    return () => {
      live = false;
    };
  }, [input, attempt]);
  const retry = React.useCallback(() => setAttempt((n) => n + 1), []);
  if (typeof input !== "function") {
    return isEmojiData(input)
      ? { data: input, error: null, status: "ready", retry }
      : { data: null, error: new TypeError("Emoji data is not emoji data"), status: "error", retry };
  }
  const current = loaded?.from === input && loaded.attempt === attempt ? loaded : null;
  if (!current) return { data: null, error: null, status: "loading", retry };
  return current.data ? { data: current.data, error: null, status: "ready", retry } : { data: null, error: current.error, status: "error", retry };
}

/**
 * Emoji data for a component: the prop, then the provider, then the built-in
 * set (dynamic import on first use). null while it loads, when it failed, and
 * on the server. useEmojiDataState also tells loading from failed.
 */
export function useEmojiData(source?: EmojiData | (() => Promise<EmojiData>)): EmojiData | null {
  return useEmojiDataState(source).data;
}

/** Recent, frequent and skin tone from localStorage, shared by every picker on the page. Defaults on the server. */
export function useEmojiPreferences(storageKey?: string): EmojiPreferences {
  const context = useEmojiContext();
  const key = storageKey ?? context.storageKey ?? "kairos-emoji";
  return React.useSyncExternalStore(
    subscribeEmojiPreferences,
    () => readEmojiPreferences(key),
    () => DEFAULT_EMOJI_PREFERENCES,
  );
}

// ── The atom ─────────────────────────────────────────────────────────────

export const emojiVariants = cva(
  ["inline-flex shrink-0 select-none items-center justify-center align-middle leading-none", emojiFontClass],
  {
    variants: {
      variant: {
        plain: "",
        // The emoji-avatar: a glyph on the raised neutral disc people's avatars use.
        tile: "rounded-full bg-raised",
      },
      size: {
        inherit: "",
        sm: "",
        md: "",
        lg: "",
        xl: "",
      },
    },
    compoundVariants: [
      { variant: "plain", size: "inherit", className: "text-[1em]" },
      { variant: "plain", size: "sm", className: "text-body leading-none" },
      { variant: "plain", size: "md", className: "text-heading-3 leading-none" },
      { variant: "plain", size: "lg", className: "text-heading-1 leading-none" },
      { variant: "plain", size: "xl", className: "text-display leading-none" },
      { variant: "tile", size: "inherit", className: "size-[1.75em]" },
      { variant: "tile", size: "sm", className: "size-6 text-caption leading-none" },
      { variant: "tile", size: "md", className: "size-8 text-body-lg leading-none" },
      { variant: "tile", size: "lg", className: "size-10 text-heading-3 leading-none" },
      { variant: "tile", size: "xl", className: "size-14 text-heading-2 leading-none" },
    ],
    defaultVariants: { variant: "plain", size: "inherit" },
  },
);

export interface EmojiProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** The glyph: "🎉". */
  emoji?: string;
  /** An image instead of a glyph (custom emoji). */
  src?: string;
  /**
   * What it means, read by screen readers: "Party popper", "Celebrating".
   * Without a label the emoji is decorative and hidden from assistive tech.
   */
  label?: string;
  /** inherit follows the text around it; sm to xl come from the type scale. */
  size?: "inherit" | "sm" | "md" | "lg" | "xl";
  /** plain glyph, or tile: the glyph on a round avatar-like disc. */
  variant?: "plain" | "tile";
  /** Draw from an image set; overrides EmojiProvider. "{code}" is replaced by "1f389". */
  imageUrl?: EmojiImageUrl;
  /** Render your own element (a link, a button) with the emoji's props. */
  asChild?: boolean;
}

/** One emoji, drawn the same way everywhere, with a text alternative when it carries meaning. */
export function Emoji({ emoji, src, label, size = "inherit", variant = "plain", imageUrl, asChild, className, ...props }: EmojiProps) {
  const context = useEmojiContext();
  const image = src ?? resolveEmojiImage(imageUrl ?? context.imageUrl, emoji);
  const [failed, setFailed] = React.useState<string | null>(null);
  const showImage = image && failed !== image;
  const Comp = asChild ? Slot : "span";
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  return (
    <Comp
      data-slot="emoji"
      data-variant={variant}
      data-size={size}
      data-image={showImage ? "" : undefined}
      className={cn(emojiVariants({ variant, size }), className)}
      {...a11y}
      {...props}
    >
      {showImage ? (
        <img
          data-slot="emoji-image"
          src={image}
          alt=""
          draggable={false}
          loading="lazy"
          onError={() => (emoji ? setFailed(image) : undefined)}
          className={cn("pointer-events-none object-contain", variant === "tile" ? "size-[0.95em]" : "size-[1em]")}
        />
      ) : (
        emoji
      )}
    </Comp>
  );
}
