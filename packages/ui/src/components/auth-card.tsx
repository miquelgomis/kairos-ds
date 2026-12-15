import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

export interface AuthCardProps extends React.ComponentProps<"div"> {
  /**
   * A picture, quote or product shot for the split layout. With media the
   * card becomes two columns once it is 48rem wide (a container query, so
   * it also works inside panels); narrower, the media is dropped and the
   * form comes first.
   */
  media?: React.ReactNode;
}

/**
 * The frame every auth screen shares: brand, title, one-line description,
 * the form, a footer link and the legal line. Centred on its own, or split
 * with a media panel when `media` is given.
 */
export function AuthCard({ media, className, children, ...props }: AuthCardProps) {
  const layout = media ? "split" : "centered";
  return (
    <div data-slot="auth-card" data-layout={layout} className={cn("@container w-full", layout === "centered" ? "max-w-md" : "max-w-5xl", className)} {...props}>
      <div className={cn("rounded-3xl border border-border bg-card text-card-foreground", layout === "split" && "grid overflow-hidden @3xl:grid-cols-2")}>
        <div data-slot="auth-card-main" className="flex min-w-0 flex-col gap-6 p-6 @md:p-9">
          {children}
        </div>
        {media ? (
          <div data-slot="auth-card-media" className="relative hidden min-h-full p-2 @3xl:block">
            <div className="relative size-full overflow-hidden rounded-2xl bg-ink text-ink-foreground">{media}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Logo or product name at the top. */
export function AuthCardBrand({ asChild = false, className, ...props }: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="auth-card-brand"
      className={cn(
        "flex items-center gap-2 font-display text-heading-4",
        "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-6 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export function AuthCardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="auth-card-header" className={cn("grid gap-1.5", className)} {...props} />;
}

export interface AuthCardTitleProps extends React.ComponentProps<"h1"> {
  /** Render your own heading level through the child. */
  asChild?: boolean;
  /** Heading element. Default "h1" (the card is the page); use "h2" when the page already has an h1. */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

/** The page's h1: "Sign in to Kairos". */
export function AuthCardTitle({ asChild = false, as = "h1", className, ...props }: AuthCardTitleProps) {
  const Comp = asChild ? Slot : as;
  return <Comp data-slot="auth-card-title" className={cn("font-display text-heading-2 text-balance", className)} {...props} />;
}

export function AuthCardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="auth-card-description" className={cn("text-body text-pretty text-muted-foreground", className)} {...props} />;
}

export function AuthCardBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="auth-card-body" className={cn("grid gap-5", className)} {...props} />;
}

/** "No account? Sign up". */
export function AuthCardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="auth-card-footer"
      className={cn(
        "text-center text-body-sm text-muted-foreground",
        "[&_a]:font-semibold [&_a]:text-foreground [&_a]:underline [&_a]:decoration-primary [&_a]:decoration-2 [&_a]:underline-offset-4 [&_a]:rounded-xs [&_a]:focus-ring",
        className,
      )}
      {...props}
    />
  );
}

/** Terms and privacy line. Small, but never hidden. */
export function AuthCardLegal({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="auth-card-legal"
      className={cn(
        "text-center text-caption text-pretty text-muted-foreground",
        "[&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-2 [&_a]:rounded-xs [&_a]:focus-ring",
        className,
      )}
      {...props}
    />
  );
}

/** A full-height page that centres the card on the canvas. */
export function AuthPage({ className, ...props }: React.ComponentProps<"main">) {
  return (
    <main
      data-slot="auth-page"
      className={cn("flex min-h-dvh w-full items-center justify-center bg-background px-4 py-10", className)}
      {...props}
    />
  );
}
