import * as React from "react";
import { cn } from "../lib/cn.ts";
import { MinusIcon, PlusIcon } from "../lib/icons.tsx";

export interface ProsConsProps extends React.ComponentProps<"div"> {
  pros: readonly React.ReactNode[];
  cons: readonly React.ReactNode[];
  /** Default "Pros". "What we like" reads well in editorial reviews. */
  prosTitle?: React.ReactNode;
  /** Default "Cons". */
  consTitle?: React.ReactNode;
  headingLevel?: 2 | 3 | 4;
  /** Your own marks (any icon source). Default plus and minus in filled circles. */
  prosIcon?: React.ReactNode;
  consIcon?: React.ReactNode;
  /** "columns": side by side from sm up, stacked on phones (default). "stacked": always one above the other. */
  layout?: "columns" | "stacked";
  /** Draw each list in a card. Default true. */
  framed?: boolean;
}

const markHost =
  "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full [&_svg]:size-3 [&_svg]:shrink-0 [&_[data-icon]]:inline-flex [&_[data-icon]]:size-3 [&_img]:size-3";

/**
 * What is good and what is not, in two lists. Reads without colour: each
 * list has its heading and its own mark (+ and −).
 */
export function ProsCons({
  pros,
  cons,
  prosTitle = "Pros",
  consTitle = "Cons",
  headingLevel = 3,
  prosIcon,
  consIcon,
  layout = "columns",
  framed = true,
  className,
  ...props
}: ProsConsProps) {
  const Heading = `h${headingLevel}` as "h3";
  const column = (kind: "pros" | "cons", items: readonly React.ReactNode[], title: React.ReactNode, icon: React.ReactNode) => (
    <section
      data-slot={kind === "pros" ? "pros-cons-pros" : "pros-cons-cons"}
      className={cn("grid content-start gap-3", framed && "rounded-2xl border border-border bg-card p-5 text-card-foreground")}
    >
      <Heading className="flex items-center gap-2 font-display text-heading-4">{title}</Heading>
      <ul className="grid gap-2.5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2.5 text-body-sm text-pretty">
            <span
              aria-hidden="true"
              className={cn(markHost, kind === "pros" ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground")}
            >
              {icon ?? (kind === "pros" ? <PlusIcon strokeWidth={2.25} /> : <MinusIcon strokeWidth={2.25} />)}
            </span>
            <span className="min-w-0">{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
  return (
    <div data-slot="pros-cons" data-layout={layout} className={cn("grid gap-4", layout === "columns" && "sm:grid-cols-2", className)} {...props}>
      {column("pros", pros, prosTitle, prosIcon)}
      {column("cons", cons, consTitle, consIcon)}
    </div>
  );
}
