import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { sanitizeUrl } from "../lib/url.ts";

export interface LogoCloudProps extends React.ComponentProps<"section"> {
  contained?: boolean;
}

/**
 * The customers or partners who vouch for a product, as a quiet row of marks.
 * Static by design: no marquee, nothing that moves for ever.
 */
export function LogoCloud({ contained = true, className, children, ...props }: LogoCloudProps) {
  return (
    <section data-slot="logo-cloud" className={cn("@container/logos w-full py-12 text-foreground", className)} {...props}>
      <div className={cn("grid gap-8 px-5 @3xl/logos:px-8", contained && "mx-auto max-w-7xl")}>{children}</div>
    </section>
  );
}

/** "Trusted by teams at". Names the section for assistive technology too. */
export function LogoCloudTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      data-slot="logo-cloud-title"
      className={cn("text-center text-label text-balance text-muted-foreground", className)}
      {...props}
    />
  );
}

export interface LogoCloudListProps extends React.ComponentProps<"ul"> {
  /** row: one centred line that wraps. grid: equal rounded tiles. Default row. */
  layout?: "row" | "grid";
}

export function LogoCloudList({ layout = "row", className, ...props }: LogoCloudListProps) {
  return (
    <ul
      data-slot="logo-cloud-list"
      data-layout={layout}
      className={cn(
        layout === "row" && "flex flex-wrap items-center justify-center gap-x-10 gap-y-6 @3xl/logos:gap-x-14",
        layout === "grid" &&
          "grid grid-cols-2 gap-2 @xl/logos:grid-cols-3 @4xl/logos:grid-cols-6 @4xl/logos:gap-3",
        className,
      )}
      {...props}
    />
  );
}

export interface LogoCloudItemProps extends React.ComponentProps<"li"> {
  /** Render the logo inside a link to the customer story. */
  href?: string;
  asChild?: boolean;
}

/**
 * One mark. Logos are shown in ink (monochrome) so no brand outshouts the
 * page; they regain their colour on hover only when they link somewhere.
 * Give each image an alt naming the company.
 */
export function LogoCloudItem({ href: hrefProp, asChild = false, className, children, ...props }: LogoCloudItemProps) {
  // javascript:, data:, vbscript: and other schemes are dropped: the logo shows without a link.
  const href = sanitizeUrl(hrefProp);
  const inner = cn(
    "flex h-10 items-center justify-center text-muted-foreground opacity-80 grayscale",
    "[&_img]:h-full [&_img]:w-auto [&_img]:max-w-32 [&_img]:object-contain [&_svg]:h-full [&_svg]:w-auto [&_svg]:shrink-0",
    // dark: logo files are drawn for light paper; tokens cannot recolour a bitmap, so invert it in the dark theme
    "dark:[&_img]:invert-[.9]",
  );
  const content = asChild ? (
    <Slot className={cn(inner, "focus-ring rounded-md transition-[filter,opacity,color] motion-hover hover:text-foreground hover:opacity-100 hover:grayscale-0")}>{children as React.ReactElement}</Slot>
  ) : href ? (
    <a href={href} className={cn(inner, "focus-ring rounded-md transition-[filter,opacity,color] motion-hover hover:text-foreground hover:opacity-100 hover:grayscale-0")}>
      {children}
    </a>
  ) : (
    <span className={inner}>{children}</span>
  );
  return (
    <li
      data-slot="logo-cloud-item"
      className={cn(
        "[[data-layout=grid]>&]:grid [[data-layout=grid]>&]:place-content-center [[data-layout=grid]>&]:rounded-2xl [[data-layout=grid]>&]:border [[data-layout=grid]>&]:border-border [[data-layout=grid]>&]:px-6 [[data-layout=grid]>&]:py-8",
        className,
      )}
      {...props}
    >
      {content}
    </li>
  );
}
