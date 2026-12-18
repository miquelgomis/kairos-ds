"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { sanitizeImgElementSrc } from "../lib/url.ts";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import { Carousel, CarouselContent, CarouselControls, CarouselItem } from "./carousel.tsx";

export interface TestimonialProps extends React.ComponentProps<"figure"> {
  /** default: a card among others. statement: one large quote that carries a section. */
  size?: "default" | "statement";
}

/** What a real person said, and who they are. */
export function Testimonial({ size = "default", className, ...props }: TestimonialProps) {
  return (
    <figure
      data-slot="testimonial"
      data-size={size}
      className={cn(
        "group/testimonial flex h-full flex-col justify-between gap-6",
        size === "default" && "rounded-2xl border border-border bg-card p-6 text-card-foreground",
        size === "statement" && "mx-auto max-w-3xl items-center gap-8 text-center",
        className,
      )}
      {...props}
    />
  );
}

/** The quote, in the display face: it is a person speaking. */
export function TestimonialQuote({ className, children, ...props }: React.ComponentProps<"blockquote">) {
  return (
    <blockquote
      data-slot="testimonial-quote"
      className={cn(
        "font-display text-pretty text-[1.1875rem] leading-snug font-semibold tracking-[-0.01em] text-foreground",
        "group-data-[size=statement]/testimonial:text-statement group-data-[size=statement]/testimonial:tracking-[-0.03em] @3xl:group-data-[size=statement]/testimonial:text-[2.25rem] @3xl:group-data-[size=statement]/testimonial:leading-[1.08]",
        className,
      )}
      {...props}
    >
      <p>
        <span aria-hidden="true">“</span>
        {children}
        <span aria-hidden="true">”</span>
      </p>
    </blockquote>
  );
}

export interface TestimonialAuthorProps extends React.ComponentProps<"figcaption"> {
  name: string;
  /** Job title and company: "Head of Support, Northwind". */
  jobTitle?: React.ReactNode;
  /** Portrait URL. Initials are shown while it loads or if it fails. */
  avatarSrc?: string;
}

export function TestimonialAuthor({ name, jobTitle, avatarSrc, className, children, ...props }: TestimonialAuthorProps) {
  // javascript:, data:text/html and other non-image URLs fall back to the initials.
  const safeAvatar = sanitizeImgElementSrc(avatarSrc);
  return (
    <figcaption
      data-slot="testimonial-author"
      className={cn("flex items-center gap-3 text-left", className)}
      {...props}
    >
      <Avatar size="lg">
        {safeAvatar ? <AvatarImage src={safeAvatar} alt="" /> : null}
        <AvatarFallback>{initialsOf(name)}</AvatarFallback>
      </Avatar>
      <span className="grid">
        <cite className="text-label font-semibold not-italic text-foreground">{name}</cite>
        {jobTitle ? <span className="text-caption text-muted-foreground">{jobTitle}</span> : null}
      </span>
      {children}
    </figcaption>
  );
}

export interface TestimonialCarouselProps extends Omit<React.ComponentProps<typeof Carousel>, "label"> {
  /** Accessible name of the carousel. Default "Testimonials". */
  label?: string;
  /** Slides per view at wide widths. Default 1. */
  perView?: 1 | 2 | 3;
}

const basis = { 1: "", 2: "@2xl:basis-1/2", 3: "@2xl:basis-1/2 @5xl:basis-1/3" } as const;

/**
 * Several testimonials, one (or a few) at a time. Never auto-advances:
 * people read at their own pace. Arrow keys and the buttons move it.
 */
export function TestimonialCarousel({ label = "Testimonials", perView = 1, className, children, ...props }: TestimonialCarouselProps) {
  const items = React.Children.toArray(children);
  return (
    <div data-slot="testimonial-carousel" className="@container">
      <Carousel label={label} opts={{ align: "start" }} className={cn("grid gap-6", className)} {...props}>
        <CarouselContent>
          {items.map((child, index) => (
            <CarouselItem key={index} index={index} className={basis[perView]}>
              {child}
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselControls />
      </Carousel>
    </div>
  );
}
