"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { ArrowDownIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";

type Fmt = (n: number) => string;

/** Every string of Conversation's parts. Part props (`label`, `title`) still win. */
export interface ConversationLabels {
  /** Name of the log. */
  log: string;
  emptyTitle: string;
  jumpToLatest: string;
  /** The scroll button's name with new messages. `fmt` formats a number in the locale. */
  jumpWithUnread: (label: string, unread: number, fmt: Fmt) => string;
}

export const defaultConversationLabels: ConversationLabels = {
  log: "Conversation",
  emptyTitle: "Nothing here yet",
  jumpToLatest: "Jump to latest",
  jumpWithUnread: (label, n, f) => `${label}, ${f(n)} new ${n === 1 ? "message" : "messages"}`,
};

const ConversationLabelsContext = React.createContext<ConversationLabels>(defaultConversationLabels);

interface ConversationContextValue {
  /** True while the view follows the newest content. */
  following: boolean;
  /** Messages that arrived since the person scrolled away. */
  unread: number;
  streaming: boolean;
  scrollToLatest: (options?: { behavior?: ScrollBehavior }) => void;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
}

const ConversationContext = React.createContext<ConversationContextValue | null>(null);

/** Read the conversation's scroll state, e.g. to scroll down after the person sends a prompt. */
export function useConversation(): ConversationContextValue {
  const ctx = React.useContext(ConversationContext);
  if (!ctx) throw new Error("useConversation must be used inside <Conversation>");
  return ctx;
}

const reducedMotion = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "off");

const countMessages = (root: Element | null) => root?.querySelectorAll('[data-slot="message"]').length ?? 0;

export interface ConversationProps extends React.ComponentProps<"div"> {
  /**
   * True while the agent is writing. The log is marked busy, so screen
   * readers read the finished turn once instead of every token.
   */
  streaming?: boolean;
  /** Distance in px from the bottom that still counts as "at the latest". Default 64. */
  threshold?: number;
  /** Called when the view starts or stops following new content. */
  onFollowingChange?: (following: boolean) => void;
  /** Every string of the parts, for translation. Defaults in defaultConversationLabels. */
  labels?: Partial<ConversationLabels>;
}

/**
 * The frame of a transcript. It follows new content while you are at the
 * bottom, lets go the moment you scroll up to read, and counts what arrived
 * while you were away.
 */
export function Conversation({
  streaming = false,
  threshold = 64,
  onFollowingChange,
  labels: labelsProp,
  className,
  children,
  ...props
}: ConversationProps) {
  const labels = React.useMemo(() => ({ ...defaultConversationLabels, ...labelsProp }), [labelsProp]);
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const [following, setFollowingState] = React.useState(true);
  const followingRef = React.useRef(true);
  const [unread, setUnread] = React.useState(0);
  const seenAtRelease = React.useRef(0);
  const lastTop = React.useRef(0);
  const onFollowingChangeRef = React.useRef(onFollowingChange);
  React.useLayoutEffect(() => {
    onFollowingChangeRef.current = onFollowingChange;
  });

  const setFollowing = React.useCallback((next: boolean) => {
    if (followingRef.current === next) return;
    followingRef.current = next;
    setFollowingState(next);
    onFollowingChangeRef.current?.(next);
    if (next) setUnread(0);
    else seenAtRelease.current = countMessages(contentRef.current);
  }, []);

  const pin = React.useCallback((behavior: ScrollBehavior = "instant") => {
    const el = viewportRef.current;
    if (!el) return;
    if (typeof el.scrollTo === "function") el.scrollTo({ top: el.scrollHeight, behavior: reducedMotion() ? "instant" : behavior });
    else el.scrollTop = el.scrollHeight;
    lastTop.current = el.scrollTop;
  }, []);

  const scrollToLatest = React.useCallback(
    ({ behavior = "smooth" }: { behavior?: ScrollBehavior } = {}) => {
      setFollowing(true);
      pin(behavior);
    },
    [pin, setFollowing],
  );

  // Start at the latest turn.
  React.useLayoutEffect(() => {
    pin("instant");
  }, [pin]);

  // Follow growth (new turns, streamed tokens, images that load) while pinned.
  React.useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const onGrow = () => {
      if (followingRef.current) pin("instant");
    };
    const resize = new ResizeObserver(onGrow);
    resize.observe(content);
    const mutations = new MutationObserver((records) => {
      // Sending a prompt always brings you back to the latest turn.
      const sent = records.some((r) =>
        Array.from(r.addedNodes).some(
          (n) => n instanceof Element && (n.matches('[data-slot="message"][data-from="user"]') || n.querySelector('[data-slot="message"][data-from="user"]')),
        ),
      );
      if (sent) {
        setFollowing(true);
        pin("smooth");
        return;
      }
      if (followingRef.current) onGrow();
      else setUnread(Math.max(0, countMessages(content) - seenAtRelease.current));
    });
    mutations.observe(content, { childList: true, subtree: true, characterData: true });
    return () => {
      resize.disconnect();
      mutations.disconnect();
    };
  }, [pin, setFollowing]);

  const ctx = React.useMemo(
    () => ({ following, unread, streaming, scrollToLatest, viewportRef, contentRef }),
    [following, unread, streaming, scrollToLatest],
  );

  const onScroll = React.useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const delta = el.scrollTop - lastTop.current;
    lastTop.current = el.scrollTop;
    // At the very bottom: follow. Moving up: release. Moving down into the
    // last few lines: follow again, so a small overshoot does not strand you.
    if (distance <= 1) setFollowing(true);
    else if (delta < -1) setFollowing(false);
    else if (delta > 0 && distance <= threshold) setFollowing(true);
  }, [threshold, setFollowing]);

  return (
    <ConversationContext value={ctx}>
      <ConversationLabelsContext value={labels}>
      <div
        data-slot="conversation"
        data-state={following ? "following" : "released"}
        data-streaming={streaming || undefined}
        className={cn("relative flex min-h-0 flex-col overflow-hidden", className)}
        onScrollCapture={(event) => {
          if (event.target === viewportRef.current) onScroll();
        }}
        onWheelCapture={(event) => {
          // A wheel or trackpad move up releases at once, even mid-animation,
          // unless a nested scroller (a code block) takes the gesture itself.
          const viewport = viewportRef.current;
          if (event.deltaY < 0 && viewport?.contains(event.target as Node) && !nestedScrollerTakesWheelUp(event.target as Element, viewport)) {
            setFollowing(false);
          }
        }}
        {...props}
      >
        {children}
      </div>
      </ConversationLabelsContext>
    </ConversationContext>
  );
}

/** Whether an element between the wheel's target and the viewport can still scroll up and so consumes the gesture. */
function nestedScrollerTakesWheelUp(target: Element, viewport: HTMLElement): boolean {
  for (let el: Element | null = target; el && el !== viewport; el = el.parentElement) {
    if (!(el instanceof HTMLElement) || el.scrollTop <= 0 || el.scrollHeight <= el.clientHeight) continue;
    const overflow = getComputedStyle(el).overflowY;
    if (overflow === "auto" || overflow === "scroll") return true;
  }
  return false;
}

export interface ConversationContentProps extends React.ComponentProps<"div"> {
  /** Name of the log for assistive tech. Default "Conversation". */
  label?: string;
  /** Classes for the inner column that holds the turns. */
  contentClassName?: string;
}

/**
 * The scrolling transcript: a `log`, so new turns are read politely in
 * order. It is focusable, so keyboard users can scroll it with the arrow
 * and page keys.
 */
export function ConversationContent({
  label: labelProp,
  contentClassName,
  className,
  children,
  ...props
}: ConversationContentProps) {
  const { viewportRef, contentRef, streaming } = useConversation();
  const t = React.useContext(ConversationLabelsContext);
  const label = labelProp ?? t.log;
  return (
    <div
      ref={viewportRef}
      data-slot="conversation-content"
      role="log"
      aria-label={label}
      aria-live="polite"
      aria-relevant="additions"
      aria-busy={streaming || undefined}
      tabIndex={0}
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]",
        "focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring", // inset ring: the log fills its frame, an outer ring would be clipped
        className,
      )}
      {...props}
    >
      <div ref={contentRef} data-slot="conversation-messages" className={cn("mx-auto grid w-full max-w-3xl gap-8 px-4 py-6", contentClassName)}>
        {children}
      </div>
    </div>
  );
}

export interface ConversationEmptyProps extends Omit<React.ComponentProps<"div">, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Any icon (SVG, icon font span with `data-icon`, or `<img>`), drawn above the title. Decorative. */
  icon?: React.ReactNode;
}

/** What an empty transcript says before the first prompt. */
export function ConversationEmpty({ title: titleProp, description, icon, className, children, ...props }: ConversationEmptyProps) {
  const t = React.useContext(ConversationLabelsContext);
  const title = titleProp ?? t.emptyTitle;
  return (
    <div data-slot="conversation-empty" className={cn("grid place-items-center gap-2 py-16 text-center", className)} {...props}>
      {icon ? (
        <span
          data-slot="conversation-empty-icon"
          aria-hidden="true"
          className="mb-2 grid size-11 place-content-center rounded-full bg-ai-muted text-ai [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-5 [&_img]:size-5"
        >
          {icon}
        </span>
      ) : null}
      <p className="font-display text-heading-3 text-balance text-foreground">{title}</p>
      {description ? <p className="max-w-sm text-body-sm text-muted-foreground">{description}</p> : null}
      {children}
    </div>
  );
}

export interface ConversationScrollButtonProps extends React.ComponentProps<"button"> {
  /** Spoken and shown label. Default "Jump to latest". */
  label?: string;
  /** Replaces the arrow. Any icon source; sized to 14px unless it carries its own `size-*`. */
  icon?: React.ReactNode;
}

/**
 * Appears only once you have scrolled away from the latest turn, with the
 * count of turns that arrived since. Activating it returns you to the
 * bottom and resumes following; focus moves to the transcript so it is
 * never lost when the button leaves.
 */
export function ConversationScrollButton({ label: labelProp, icon, className, onClick, ...props }: ConversationScrollButtonProps) {
  const { following, unread, scrollToLatest, viewportRef } = useConversation();
  const t = React.useContext(ConversationLabelsContext);
  const { locale } = useLocale();
  const fmt: Fmt = (n) => formatNumber(n, locale);
  const label = labelProp ?? t.jumpToLatest;
  if (following) return null;
  return (
    <button
      type="button"
      data-slot="conversation-scroll-button"
      data-unread={unread || undefined}
      aria-label={unread ? t.jumpWithUnread(label, unread, fmt) : label}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        const hadFocus = event.currentTarget === document.activeElement;
        scrollToLatest();
        if (hadFocus) viewportRef.current?.focus({ preventScroll: true });
      }}
      className={cn(
        "absolute inset-x-0 bottom-4 z-10 mx-auto inline-flex h-9 w-fit items-center gap-2 rounded-full border border-border bg-popover pr-3 pl-3 text-label text-popover-foreground shadow-md",
        "animate-snap-in pressable hover:bg-accent hover:text-accent-foreground focus-ring",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    >
      {icon ?? <ArrowDownIcon aria-hidden="true" />}
      <span>{label}</span>
      {unread ? (
        <span aria-hidden="true" className="grid h-5 min-w-5 place-content-center rounded-full bg-ai px-1.5 text-caption font-semibold text-ai-foreground tabular-nums animate-snap-in">
          {fmt(unread)}
        </span>
      ) : null}
    </button>
  );
}
