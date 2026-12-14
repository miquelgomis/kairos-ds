import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";

const messageVariants = cva("group/message grid gap-1.5", {
  variants: {
    from: {
      // The person speaks in the serif voice; the agent in the interface voice.
      user: "ml-auto max-w-[80%] justify-items-end",
      agent: "max-w-full",
      system: "max-w-full justify-items-center text-center",
    },
  },
  defaultVariants: { from: "agent" },
});

export interface MessageProps extends React.ComponentProps<"article">, VariantProps<typeof messageVariants> {}

export function Message({ from = "agent", className, ...props }: MessageProps) {
  return <article data-slot="message" data-from={from} className={cn(messageVariants({ from }), className)} {...props} />;
}

export function MessageAuthor({ className, ...props }: React.ComponentProps<"header">) {
  return (
    <header
      data-slot="message-author"
      className={cn("flex items-center gap-2 font-mono text-overline uppercase text-muted-foreground", className)}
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
        "group-data-[from=user]/message:rounded-lg group-data-[from=user]/message:bg-muted group-data-[from=user]/message:px-4 group-data-[from=user]/message:py-2.5 group-data-[from=user]/message:font-serif group-data-[from=user]/message:text-body-lg",
        "group-data-[from=system]/message:font-mono group-data-[from=system]/message:text-overline group-data-[from=system]/message:text-muted-foreground",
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
