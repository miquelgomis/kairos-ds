import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface TypographyListProps extends React.ComponentProps<"ul"> {
  /**
   * Marker style. "decimal" renders an <ol>; the rest render a <ul>.
   * "icon": no marker, each item shows its own `icon` (checks, crosses, feature glyphs).
   */
  variant?: "disc" | "decimal" | "dash" | "icon" | "none";
  /** Space between items. Default "md". */
  spacing?: "sm" | "md" | "lg";
  /** Text size. Default "md" (body). */
  size?: "sm" | "md" | "lg";
  /** Override the element ("ol" for an ordered list drawn with dashes). */
  as?: "ul" | "ol";
}

const spacingClass = { sm: "space-y-1", md: "space-y-2", lg: "space-y-3" } as const;
const sizeClass = { sm: "text-body-sm", md: "text-body", lg: "text-body-lg" } as const;

/** Bulleted, numbered, dashed or icon lists for content. Named TypographyList to leave List free for interactive lists. */
export function TypographyList({ variant = "disc", spacing = "md", size = "md", as, className, ...props }: TypographyListProps) {
  const Tag = (as ?? (variant === "decimal" ? "ol" : "ul")) as React.ElementType;
  return (
    <Tag
      data-slot="typography-list"
      data-variant={variant}
      className={cn(
        "group/typography-list text-foreground",
        sizeClass[size],
        spacingClass[spacing],
        variant === "disc" && "list-disc pl-[1.5em] marker:text-muted-foreground",
        variant === "decimal" && "list-decimal pl-[1.75em] marker:font-semibold marker:tabular-nums marker:text-muted-foreground",
        variant === "dash" && "list-['–__'] pl-[1.25em] marker:text-muted-foreground",
        (variant === "icon" || variant === "none") && "list-none pl-0",
        className,
      )}
      {...props}
    />
  );
}

export interface TypographyListItemProps extends React.ComponentProps<"li"> {
  /** A glyph in the marker gutter (with variant="icon"). Decorative: say the meaning in the text too. */
  icon?: React.ReactNode;
}

export function TypographyListItem({ icon, className, children, ...props }: TypographyListItemProps) {
  if (icon === undefined) {
    return <li data-slot="typography-list-item" className={cn("pl-[0.25em]", className)} {...props}>{children}</li>;
  }
  return (
    <li data-slot="typography-list-item" className={cn("flex items-start gap-2.5", className)} {...props}>
      <span
        data-slot="typography-list-icon"
        aria-hidden="true"
        className="flex h-[1lh] shrink-0 items-center text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1em] [&_[data-icon]]:shrink-0"
      >
        {icon}
      </span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

export interface TypographyDescriptionListProps extends React.ComponentProps<"dl"> {
  /**
   * "stacked": term above details. "inline": term and details side by side (stacked on phones).
   * "leader": term … details on one line, joined by a dotted leader, like a timetable or a spec sheet.
   * inline and leader need each pair wrapped in TypographyDescriptionItem.
   */
  layout?: "stacked" | "inline" | "leader";
}

/** Term–details pairs: specifications, glossaries, order summaries, metadata. */
export function TypographyDescriptionList({ layout = "stacked", className, ...props }: TypographyDescriptionListProps) {
  return (
    <dl
      data-slot="typography-description-list"
      data-layout={layout}
      className={cn("group/dl grid text-body-sm", layout === "stacked" ? "gap-4" : layout === "inline" ? "gap-3" : "gap-1.5", className)}
      {...props}
    />
  );
}

/** Groups one term with its details (a <div>, which HTML allows inside <dl>). */
export function TypographyDescriptionItem({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="typography-description-item"
      className={cn(
        "grid gap-1",
        "group-data-[layout=inline]/dl:sm:grid-cols-[minmax(8rem,14rem)_minmax(0,1fr)] group-data-[layout=inline]/dl:sm:gap-4",
        "group-data-[layout=leader]/dl:flex group-data-[layout=leader]/dl:items-baseline group-data-[layout=leader]/dl:gap-2",
        className,
      )}
      {...props}
    />
  );
}

export function TypographyDescriptionTerm({ className, ...props }: React.ComponentProps<"dt">) {
  return (
    <dt
      data-slot="typography-description-term"
      className={cn(
        "font-medium text-foreground",
        "group-data-[layout=inline]/dl:text-muted-foreground group-data-[layout=inline]/dl:font-normal",
        "group-data-[layout=leader]/dl:flex group-data-[layout=leader]/dl:min-w-0 group-data-[layout=leader]/dl:flex-1 group-data-[layout=leader]/dl:items-baseline group-data-[layout=leader]/dl:gap-2 group-data-[layout=leader]/dl:font-normal group-data-[layout=leader]/dl:text-muted-foreground",
        "group-data-[layout=leader]/dl:after:leader group-data-[layout=leader]/dl:after:content-['']",
        className,
      )}
      {...props}
    />
  );
}

export function TypographyDescriptionDetails({ className, ...props }: React.ComponentProps<"dd">) {
  return (
    <dd
      data-slot="typography-description-details"
      className={cn(
        "min-w-0 text-foreground",
        "group-data-[layout=stacked]/dl:text-muted-foreground",
        "group-data-[layout=leader]/dl:shrink-0 group-data-[layout=leader]/dl:text-right group-data-[layout=leader]/dl:tabular-nums",
        className,
      )}
      {...props}
    />
  );
}
