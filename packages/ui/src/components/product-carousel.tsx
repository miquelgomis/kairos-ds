"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import {
  CardCarousel,
  CardCarouselContent,
  CardCarouselHeader,
  CardCarouselItem,
  CardCarouselNav,
  CardCarouselProgress,
  CardCarouselTitle,
  type CardCarouselProps,
} from "./card-carousel.tsx";

export interface ProductCarouselProps extends Omit<CardCarouselProps, "label" | "title"> {
  /** Visible heading, also the carousel's accessible name. Default "You may also like". */
  title?: string;
  /** Heading level. Default 2. */
  headingLevel?: 2 | 3 | 4;
  /** A link beside the title, e.g. "Shop all". */
  action?: React.ReactNode;
  /** Show the scroll hairline under the row. Default true. */
  showProgress?: boolean;
}

/**
 * A "You may also like" row for product and cart pages: a heading, compact
 * previous/next buttons, and ProductCards paging sideways. Two cards per view
 * on phones (with the third peeking), three on tablets, four or five on desktops.
 */
export function ProductCarousel({
  title = "You may also like",
  headingLevel = 2,
  action,
  showProgress = true,
  perView = { base: 2, md: 3, lg: 4, xl: 5 },
  gap = "md",
  className,
  children,
  ...props
}: ProductCarouselProps) {
  const id = React.useId();
  return (
    <CardCarousel
      data-slot="product-carousel"
      label={title}
      aria-labelledby={`${id}-title`}
      perView={perView}
      gap={gap}
      className={cn("w-full", className)}
      {...props}
    >
      <CardCarouselHeader>
        <div className="flex min-w-0 items-baseline gap-4">
          <CardCarouselTitle level={headingLevel} id={`${id}-title`}>
            {title}
          </CardCarouselTitle>
          {action ? <div data-slot="product-carousel-action" className="shrink-0 text-body-sm">{action}</div> : null}
        </div>
        <CardCarouselNav />
      </CardCarouselHeader>
      <CardCarouselContent>{children}</CardCarouselContent>
      {showProgress ? <CardCarouselProgress /> : null}
    </CardCarousel>
  );
}

/** One product's cell. Put a ProductCard inside. */
export function ProductCarouselItem({ className, ...props }: React.ComponentProps<typeof CardCarouselItem>) {
  return <CardCarouselItem data-slot="product-carousel-item" className={cn("[&>[data-slot=product-card]]:h-full", className)} {...props} />;
}
