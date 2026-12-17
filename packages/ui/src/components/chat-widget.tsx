"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Dialog as DialogPrimitive } from "radix-ui";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { ChevronDownIcon, CloseIcon, MessageCircleIcon } from "../lib/icons.tsx";
import { PromptInputDropArea } from "./prompt-input.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

type Fmt = (n: number) => string;

/** Every string of ChatWidget and its parts. Part props like `label` still win. */
export interface ChatWidgetLabels {
  /** Announced when replies arrive while closed. */
  unreadAnnouncement: (unread: number, fmt: Fmt) => string;
  /** Default name of the launcher. */
  trigger: string;
  /** The launcher's name with unread replies. */
  triggerUnread: (label: string, unread: number, fmt: Fmt) => string;
  minimise: string;
  end: string;
  status: Record<ChatAgentStatus, string>;
}

export const defaultChatWidgetLabels: ChatWidgetLabels = {
  unreadAnnouncement: (n, f) => `${f(n)} unread ${n === 1 ? "message" : "messages"} in chat`,
  trigger: "Chat with us",
  triggerUnread: (label, n, f) => `${label}, ${f(n)} unread ${n === 1 ? "message" : "messages"}`,
  minimise: "Minimise chat",
  end: "End chat",
  status: { online: "Online", away: "Away", offline: "Offline" },
};

interface ChatWidgetContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  unread: number;
  side: "left" | "right";
  labels: ChatWidgetLabels;
}

const ChatWidgetContext = React.createContext<ChatWidgetContextValue | null>(null);

function useChatWidget(part: string) {
  const ctx = React.useContext(ChatWidgetContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <ChatWidget>`);
  return ctx;
}

export interface ChatWidgetProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Replies that arrived while the panel was closed. Shown on the launcher. */
  unread?: number;
  /** Corner of the viewport. Default "right". */
  side?: "left" | "right";
  children?: React.ReactNode;
  /** Every string of the parts, for translation. Defaults in defaultChatWidgetLabels. */
  labels?: Partial<Omit<ChatWidgetLabels, "status">> & { status?: Partial<ChatWidgetLabels["status"]> };
}

/**
 * A support chat for any website: a launcher in the corner and a panel
 * that opens above it. The page stays usable while the panel is open;
 * on small screens the panel takes the whole screen. Escape or the
 * minimise control closes it and returns focus to the launcher.
 */
export function ChatWidget({ open: openProp, defaultOpen = false, onOpenChange, unread = 0, side = "right", labels: labelsProp, children }: ChatWidgetProps) {
  const labels = React.useMemo(
    () => ({ ...defaultChatWidgetLabels, ...labelsProp, status: { ...defaultChatWidgetLabels.status, ...labelsProp?.status } }),
    [labelsProp],
  );
  const { locale } = useLocale();
  const wording = React.useRef({ labels, locale });
  // Read by effects and callbacks; updated after render, never during it.
  React.useLayoutEffect(() => {
    wording.current = { labels, locale };
  });
  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const setOpen = React.useCallback(
    (next: boolean) => {
      setOpenState(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  const lastUnread = React.useRef(unread);
  React.useEffect(() => {
    if (!open && unread > lastUnread.current) {
      const { labels: t, locale: l } = wording.current;
      announce(t.unreadAnnouncement(unread, (n) => formatNumber(n, l)));
    }
    lastUnread.current = unread;
  }, [unread, open]);
  const ctx = React.useMemo(() => ({ open, setOpen, unread, side, labels }), [open, setOpen, unread, side, labels]);
  return (
    <ChatWidgetContext value={ctx}>
      <DialogPrimitive.Root open={open} onOpenChange={setOpen} modal={false}>
        {children}
      </DialogPrimitive.Root>
    </ChatWidgetContext>
  );
}

const launcherVariants = cva(
  [
    "fixed bottom-5 z-header grid size-14 place-content-center rounded-full shadow-lg pressable focus-ring",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-6 [&_svg]:transition-[rotate,opacity] [&_svg]:motion-press",
    "[&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-6 [&_img]:size-6",
  ],
  {
    variants: {
      variant: {
        /** Ink: quiet on any brand. */
        default: "bg-foreground text-background hover:bg-foreground/90",
        /** Pink, for sites where opening the chat is the main thing a visitor does. */
        primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface ChatWidgetTriggerProps extends React.ComponentProps<"button">, VariantProps<typeof launcherVariants> {
  /** Accessible name. Default "Chat with us". */
  label?: string;
}

/** The round launcher. Shows the unread count while closed; hides on small screens while open. */
export function ChatWidgetTrigger({ label: labelProp, variant, className, children, ...props }: ChatWidgetTriggerProps) {
  const { open, unread, side, labels } = useChatWidget("ChatWidgetTrigger");
  const { locale } = useLocale();
  const fmt: Fmt = (n) => formatNumber(n, locale);
  const label = labelProp ?? labels.trigger;
  const name = open ? labels.minimise : unread ? labels.triggerUnread(label, unread, fmt) : label;
  return (
    <DialogPrimitive.Trigger asChild>
      <button
        type="button"
        data-slot="chat-widget-trigger"
        data-variant={variant ?? "default"}
        aria-label={name}
        className={cn(launcherVariants({ variant }), side === "right" ? "right-5" : "left-5", open && "max-sm:hidden", className)}
        {...props}
      >
        {children ?? (open ? <ChevronDownIcon /> : <MessageCircleIcon />)}
        {!open && unread ? (
          <span
            data-slot="chat-widget-badge"
            aria-hidden="true"
            className="absolute -top-1 -right-1 grid h-5.5 min-w-5.5 place-content-center rounded-full border-2 border-background bg-highlight px-1.5 text-caption leading-none font-semibold text-highlight-foreground tabular-nums animate-snap-in"
          >
            {unread > 9 ? `${fmt(9)}+` : fmt(unread)}
          </span>
        ) : null}
      </button>
    </DialogPrimitive.Trigger>
  );
}

export interface ChatWidgetPanelProps extends React.ComponentProps<typeof DialogPrimitive.Content> {
  /** Where the panel is portalled. Default document.body. */
  container?: HTMLElement | null;
  /** Files dropped anywhere on the panel attach to its PromptInput. Default true. */
  dropToAttach?: boolean;
}

/** The panel: a non-modal dialog above the launcher, full screen on phones. */
export function ChatWidgetPanel({ className, onInteractOutside, container, dropToAttach = true, children, ...props }: ChatWidgetPanelProps) {
  const { side } = useChatWidget("ChatWidgetPanel");
  return (
    <DialogPrimitive.Portal container={container}>
      <DialogPrimitive.Content
        data-slot="chat-widget-panel"
        aria-describedby={undefined}
        onInteractOutside={(event) => {
          onInteractOutside?.(event);
          // Reading the page must not close the conversation.
          event.preventDefault();
        }}
        className={cn(
          "fixed inset-0 z-modal flex flex-col overflow-hidden bg-popover text-popover-foreground outline-none",
          "sm:inset-auto sm:bottom-24 sm:h-[min(40rem,calc(100dvh-8rem))] sm:w-[min(24rem,calc(100vw-2.5rem))] sm:rounded-2xl sm:border sm:border-border sm:shadow-lg",
          side === "right" ? "sm:right-5 sm:origin-bottom-right" : "sm:left-5 sm:origin-bottom-left",
          "[--kairos-from-y:1] data-[state=open]:animate-enter-popover data-[state=closed]:animate-exit-popover",
          className,
        )}
        {...props}
      >
        {/* display: contents keeps the panel's flex layout; the overlay still covers the panel. */}
        <PromptInputDropArea disabled={!dropToAttach} className="static contents">
          {children}
        </PromptInputDropArea>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export type ChatAgentStatus = "online" | "away" | "offline";

export interface ChatWidgetHeaderProps extends Omit<React.ComponentProps<"header">, "title"> {
  /** Who answers: a person, a team or a bot. */
  name: string;
  /** Avatar image. Falls back to `avatar`, then the name's initial. */
  avatarUrl?: string;
  /** A custom avatar: a logo, an icon from any source, or an `<Avatar>`. Decorative; the name is read. */
  avatar?: React.ReactNode;
  status?: ChatAgentStatus;
  /** Replaces the status word, e.g. "Usually replies in 2 min". */
  statusText?: string;
  /** Extra controls before minimise, e.g. a menu. */
  actions?: React.ReactNode;
  /** Show a close (end chat) control as well as minimise. */
  onEnd?: () => void;
}

/** Identity and availability of whoever answers, plus minimise. */
export function ChatWidgetHeader({ name, avatarUrl, avatar, status = "online", statusText: text, actions, onEnd, className, ...props }: ChatWidgetHeaderProps) {
  const { setOpen, labels } = useChatWidget("ChatWidgetHeader");
  const statusText = labels.status;
  return (
    <header data-slot="chat-widget-header" data-status={status} className={cn("flex shrink-0 items-center gap-3 border-b border-border px-4 py-3", className)} {...props}>
      <span className="relative shrink-0">
        {avatarUrl ? (
          <img src={avatarUrl} alt="" className="size-9 rounded-full object-cover" />
        ) : avatar ? (
          <span
            aria-hidden="true"
            data-slot="chat-widget-avatar"
            className="grid size-9 place-content-center overflow-hidden rounded-full bg-foreground/10 text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-5 [&_img]:size-full [&_img]:object-cover"
          >
            {avatar}
          </span>
        ) : (
          <span aria-hidden="true" className="grid size-9 place-content-center rounded-full bg-foreground/10 font-display text-heading-4 text-foreground">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <span
          aria-hidden="true"
          className={cn(
            "absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-popover",
            status === "online" && "bg-success",
            status === "away" && "bg-warning",
            status === "offline" && "bg-muted-foreground",
          )}
        />
      </span>
      <div className="grid min-w-0 flex-1">
        <DialogPrimitive.Title data-slot="chat-widget-title" className="truncate font-display text-heading-4 text-foreground">
          {name}
        </DialogPrimitive.Title>
        <p data-slot="chat-widget-status" className="truncate text-body-sm text-muted-foreground">
          <span className="sr-only">{statusText[status]}. </span>
          <span aria-hidden={text ? undefined : true}>{text ?? statusText[status]}</span>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {actions}
        <HeaderButton label={labels.minimise} onClick={() => setOpen(false)}>
          <ChevronDownIcon />
        </HeaderButton>
        {onEnd ? (
          <HeaderButton label={labels.end} onClick={onEnd}>
            <CloseIcon />
          </HeaderButton>
        ) : null}
      </div>
    </header>
  );
}

function HeaderButton({ label, className, ...props }: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      data-slot="chat-widget-action"
      aria-label={label}
      title={label}
      className={cn(
        "grid size-9 place-content-center rounded-full text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

/** Holds the conversation; grows to fill the panel. */
export function ChatWidgetBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="chat-widget-body" className={cn("flex min-h-0 flex-1 flex-col", className)} {...props} />;
}

/** The prompt area, plus an optional line such as a privacy note. */
export function ChatWidgetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="chat-widget-footer" className={cn("grid shrink-0 gap-2 border-t border-border p-3", className)} {...props} />;
}
