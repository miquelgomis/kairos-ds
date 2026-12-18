import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { iconHost, iconHostSm } from "./icon.tsx";

const messageVariants = cva("group/message grid gap-1.5 animate-enter-content", {
  variants: {
    from: {
      // The person speaks in the serif voice; the agent in the interface voice.
      user: "ms-auto max-w-[80%] justify-items-end",
      agent: "max-w-full",
      system: "max-w-full justify-items-center text-center",
    },
  },
  defaultVariants: { from: "agent" },
});

export interface MessageProps extends React.ComponentProps<"article">, VariantProps<typeof messageVariants> {
  /** Delivery of a message the person sent. "sending" is drawn lighter; "failed" pairs with MessageFailed. */
  status?: "sending" | "sent" | "failed";
}

export function Message({ from = "agent", status, className, ...props }: MessageProps) {
  return (
    <article
      data-slot="message"
      data-from={from}
      data-status={status}
      aria-busy={status === "sending" || undefined}
      className={cn(messageVariants({ from }), "data-[status=sending]:opacity-70", className)}
      {...props}
    />
  );
}

export function MessageAuthor({ className, ...props }: React.ComponentProps<"header">) {
  return (
    <header
      data-slot="message-author"
      className={cn(iconHostSm, "flex items-center gap-2 text-caption font-semibold text-muted-foreground group-data-[from=agent]/message:before:size-2.5 group-data-[from=agent]/message:before:shrink-0 group-data-[from=agent]/message:before:rounded-full group-data-[from=agent]/message:before:bg-ai group-data-[from=agent]/message:before:content-['']", className)}
      {...props}
    />
  );
}

export function MessageContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-content"
      className={cn(
        "text-body [&>*+*]:mt-3",
        "group-data-[from=user]/message:rounded-2xl group-data-[from=user]/message:rounded-ee-md group-data-[from=user]/message:bg-muted group-data-[from=user]/message:px-4 group-data-[from=user]/message:py-2.5",
        "group-data-[from=system]/message:text-caption group-data-[from=system]/message:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** Copy, retry, feedback. Visible on hover and focus, always reachable by keyboard. */
export function MessageActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-actions"
      className={cn(
        "flex items-center gap-1 opacity-100 transition-opacity motion-hover",
        "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/message:opacity-100 [@media(hover:hover)]:group-focus-within/message:opacity-100",
        className,
      )}
      {...props}
    />
  );
}

export interface MessageFailedLabels {
  /** Default of the reason prop. */
  notSent: string;
  retry: string;
}

export const defaultMessageFailedLabels: MessageFailedLabels = {
  notSent: "Not sent.",
  retry: "Retry",
};

export interface MessageFailedProps extends React.ComponentProps<"p"> {
  /** Shows a Retry control. */
  onRetry?: () => void;
  /** What happened. Default "Not sent." */
  reason?: React.ReactNode;
  /** Every string, for translation. The reason prop still wins. Defaults in defaultMessageFailedLabels. */
  labels?: Partial<MessageFailedLabels>;
}

/** Says a message did not go out, and offers to send it again. */
export function MessageFailed({ onRetry, reason: reasonProp, labels: labelsProp, className, children, ...props }: MessageFailedProps) {
  const t = { ...defaultMessageFailedLabels, ...labelsProp };
  const reason = reasonProp ?? t.notSent;
  return (
    <p data-slot="message-failed" className={cn("flex items-center gap-2 text-body-sm text-destructive", iconHost, className)} {...props}>
      <span>{reason}</span>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-xs font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-3 focus-ring"
        >
          {t.retry}
        </button>
      ) : null}
      {children}
    </p>
  );
}
