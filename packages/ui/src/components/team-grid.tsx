import * as React from "react";
import { cn } from "../lib/cn.ts";
import { sanitizeImgElementSrc } from "../lib/url.ts";
import { initialsOf } from "../lib/initials.ts";

export interface TeamGridProps extends React.ComponentProps<"ul"> {
  /** Columns at full width. Default 4. */
  columns?: 2 | 3 | 4;
}

const columnClasses = {
  2: "@lg/team:grid-cols-2",
  3: "@lg/team:grid-cols-2 @3xl/team:grid-cols-3",
  4: "@lg/team:grid-cols-2 @3xl/team:grid-cols-3 @5xl/team:grid-cols-4",
} as const;

/** The people behind a product. Wrap in any section; the grid fits its own width. */
export function TeamGrid({ columns = 4, className, ...props }: TeamGridProps) {
  return (
    <div className="@container/team w-full">
      <ul
        data-slot="team-grid"
        className={cn("grid grid-cols-1 gap-x-6 gap-y-10", columnClasses[columns], className)}
        {...props}
      />
    </div>
  );
}

export function TeamMember({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li data-slot="team-member" className={cn("grid content-start gap-3", className)} {...props} />
  );
}

export interface TeamMemberPhotoProps extends React.ComponentProps<"div"> {
  /** Portrait URL. Without it, initials stand in. */
  src?: string;
  /** Name, for the initials fallback. The photo itself is decorative: the name follows. */
  name: string;
}

/** A 4:5 portrait. */
export function TeamMemberPhoto({ src: srcProp, name, className, ...props }: TeamMemberPhotoProps) {
  // javascript:, data:text/html and other non-image URLs fall back to the initials.
  const src = sanitizeImgElementSrc(srcProp);
  return (
    <div
      data-slot="team-member-photo"
      className={cn("relative aspect-[4/5] overflow-hidden rounded-2xl bg-raised", className)}
      {...props}
    >
      {src ? (
        <img src={src} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true" className="grid size-full place-content-center font-display text-heading-1 text-muted-foreground">
          {initialsOf(name)}
        </span>
      )}
    </div>
  );
}

export function TeamMemberName({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="team-member-name" className={cn("font-display text-heading-4", className)} {...props} />;
}

export function TeamMemberRole({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="team-member-role" className={cn("-mt-2 text-body-sm text-muted-foreground", className)} {...props} />;
}

export function TeamMemberBio({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="team-member-bio" className={cn("text-pretty text-body-sm text-foreground/85", className)} {...props} />;
}

/** Profile links. Icon-only links need aria-label: "Ana López on LinkedIn". */
export function TeamMemberLinks({ className, children, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="team-member-links"
      className={cn(
        "flex items-center gap-1.5",
        "[&_a]:pressable [&_a]:focus-ring [&_a]:grid [&_a]:size-9 [&_a]:place-content-center [&_a]:rounded-full [&_a]:border [&_a]:border-border [&_a]:text-muted-foreground [&_a:hover]:border-foreground [&_a:hover]:text-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    >
      {React.Children.map(children, (child) => (child ? <li>{child}</li> : null))}
    </ul>
  );
}
