import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { iconHost, iconHostSm } from "./icon.tsx";
import { Slot } from "../lib/slot.tsx";

export const cardVariants = cva(
  [
    "group/card relative isolate flex flex-col gap-(--card-gap) overflow-hidden rounded-2xl py-(--card-pad) text-card-foreground",
    // horizontal: the media takes the start side (--card-media-size, default 40%) and the content flows beside it
    "data-[orientation=horizontal]:sm:min-h-44 data-[orientation=horizontal]:sm:ps-(--card-media-size,40%)",
  ],
  {
    variants: {
      variant: {
        /** A 1px border on card: the default. Flat. */
        outline: "border border-border bg-card",
        /** Lifted off the page: a 2px printed shadow. */
        elevated: "border border-border bg-card shadow-sm",
        /** A tonal block with no outline, for dense dashboards and grouped settings. */
        filled: "bg-muted",
        /** No surface at all: structure from spacing only. Padding collapses at the sides. */
        ghost: "bg-transparent [--card-pad-x:0rem]",
      },
      size: {
        sm: "[--card-pad:--spacing(4)] [--card-gap:--spacing(3)]",
        md: "[--card-pad:--spacing(5)] [--card-gap:--spacing(4)]",
        lg: "[--card-pad:--spacing(7)] [--card-gap:--spacing(5)]",
      },
      interactive: {
        true: [
          "cursor-pointer focus-ring",
          // it lifts like a sticker on hover and presses flat on click
          "transition-[translate,box-shadow,border-color,background-color] motion-hover",
          "hover:-translate-y-0.5 hover:border-input hover:shadow-md active:translate-y-0 active:shadow-xs active:motion-press",
          "data-[variant=ghost]:hover:translate-y-0 data-[variant=ghost]:hover:shadow-none",
        ],
        false: "",
      },
    },
    defaultVariants: { variant: "outline", size: "md", interactive: false },
  },
);

export interface CardProps extends React.ComponentProps<"div">, VariantProps<typeof cardVariants> {
  /** Media beside the content (from the sm breakpoint) instead of above it. */
  orientation?: "vertical" | "horizontal";
  /** Render the child element (e.g. a link) as the card. Use with interactive for a whole-card link. */
  asChild?: boolean;
}

/** A bounded surface that groups one subject: a run, a product, an article, a plan. */
export function Card({ className, variant, size, interactive, orientation = "vertical", asChild = false, ...props }: CardProps) {
  const Comp = asChild ? Slot : "div";
  // An interactive <div> with onClick (only possible from client code) acts as a button:
  // a tab stop, announced as a button, activated with Enter and Space.
  const buttonLike = Boolean(interactive) && !asChild && typeof props.onClick === "function";
  const buttonProps: React.ComponentProps<"div"> = buttonLike
    ? {
        role: props.role ?? "button",
        tabIndex: props.tabIndex ?? 0,
        onKeyDown: (event) => {
          props.onKeyDown?.(event);
          if (event.defaultPrevented || event.target !== event.currentTarget) return;
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.click();
          } else if (event.key === " ") {
            event.preventDefault();
          }
        },
        onKeyUp: (event) => {
          props.onKeyUp?.(event);
          if (event.defaultPrevented || event.target !== event.currentTarget) return;
          if (event.key === " ") event.currentTarget.click();
        },
      }
    : {};
  return (
    <Comp
      data-slot="card"
      data-variant={variant ?? "outline"}
      data-size={size ?? "md"}
      data-orientation={orientation}
      data-interactive={interactive || undefined}
      className={cn(cardVariants({ variant, size, interactive }), className)}
      {...props}
      {...buttonProps}
    />
  );
}

const inset = "px-(--card-pad-x,var(--card-pad))";

export interface CardMediaProps extends React.ComponentProps<"div"> {
  /** Width / height. Default 16/9 (also used when the ratio is not a positive finite number). Ignored when fill is set. */
  ratio?: number;
  /** Cover the whole card, behind the content (overlay layout). */
  fill?: boolean;
  /** With fill: a tonal scrim under the content so text stays legible. Default true. */
  scrim?: boolean;
  /** Keep the card's padding around the media instead of bleeding to the edges. */
  inset?: boolean;
}

/**
 * An image, video or illustration. Bleeds to the card's edges by default;
 * the child (img, video, picture, next/image) is cropped to cover.
 * Interactive cards zoom it slightly on hover.
 */
export function CardMedia({ ratio = 16 / 9, fill = false, scrim = true, inset: padded = false, className, style, ...props }: CardMediaProps) {
  return (
    <div
      data-slot="card-media"
      data-fill={fill || undefined}
      className={cn(
        "relative overflow-hidden bg-muted",
        "[&>img,&>video,&>picture>img]:size-full [&>img,&>video,&>picture>img]:object-cover",
        "[&>img,&>video,&>picture>img]:transition-[scale] [&>img,&>video,&>picture>img]:motion-layout group-data-interactive/card:group-hover/card:[&>img,&>video,&>picture>img]:scale-[1.03]",
        fill
          ? [
              "absolute! inset-0 -z-10",
              scrim && "after:absolute after:inset-0 after:bg-linear-to-t after:from-background/95 after:via-background/55 after:to-background/0 after:content-['']",
            ]
          : padded
            ? "mx-(--card-pad) rounded-xl first:mt-0"
            : [
                // bleed: cancel the card's top padding when first, bottom padding when last
                "first:-mt-(--card-pad) last:-mb-(--card-pad)",
                "group-data-[orientation=horizontal]/card:sm:absolute group-data-[orientation=horizontal]/card:sm:inset-y-0 group-data-[orientation=horizontal]/card:sm:start-0 group-data-[orientation=horizontal]/card:sm:m-0 group-data-[orientation=horizontal]/card:sm:aspect-auto! group-data-[orientation=horizontal]/card:sm:w-(--card-media-size,40%)",
              ],
        className,
      )}
      style={fill ? style : { aspectRatio: String(typeof ratio === "number" && ratio > 0 && Number.isFinite(ratio) ? ratio : 16 / 9), ...style }}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "grid auto-rows-min grid-rows-[auto_auto] items-start gap-1 has-data-[slot=card-action]:grid-cols-[1fr_auto]",
        "group-has-data-[fill]/card:mt-auto",
        inset,
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn(iconHost, "[&:has(>svg,>[data-icon])]:flex [&:has(>svg,>[data-icon])]:items-center [&:has(>svg,>[data-icon])]:gap-2", "font-display text-heading-4 group-data-[size=lg]/card:text-heading-3 group-data-[size=sm]/card:text-body group-data-[size=sm]/card:font-semibold", className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-description" className={cn("text-body-sm text-muted-foreground", className)} {...props} />;
}

/** A small sentence-case tag above the title: category, status, a date. */
export function CardEyebrow({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-eyebrow" className={cn("flex items-center gap-1.5 text-overline text-muted-foreground", iconHostSm, className)} {...props} />;
}

export function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn("relative z-20 col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn(inset, className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("relative z-20 flex items-center gap-2 group-data-[orientation=horizontal]/card:sm:mt-auto group-has-data-[fill]/card:mt-0", inset, className)}
      {...props}
    />
  );
}
