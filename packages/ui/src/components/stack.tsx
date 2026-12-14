import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { flexLayout, type FlexLayoutProps } from "./flex.tsx";

export interface StackProps extends React.ComponentProps<"div">, Omit<FlexLayoutProps, "wrap"> {
  /** The element to render. Default "div". Use "ul"/"ol" for lists; dividers then render as list items. */
  as?: React.ElementType;
  /** Merge onto the single child instead of rendering an element. Dividers are ignored with asChild. */
  asChild?: boolean;
  /**
   * A hairline between children. `true` draws a rule that follows the stack's
   * axis, even when the direction changes per breakpoint; pass a node to use your own.
   */
  divider?: boolean | React.ReactNode;
  /** Let children wrap (horizontal stacks). */
  wrap?: FlexLayoutProps["wrap"];
}

/**
 * Children in one line, evenly spaced: vertical by default, horizontal or
 * responsive with `direction`. The everyday layout primitive.
 */
export function Stack({
  as: Tag = "div",
  asChild = false,
  direction = "column",
  gap = 4,
  divider,
  align,
  justify,
  wrap,
  gapX,
  gapY,
  p,
  px,
  py,
  className,
  style,
  children,
  ...props
}: StackProps) {
  const r = flexLayout({ direction, align, justify, wrap, gap, gapX, gapY, p, px, py });
  const Comp = asChild ? Slot : Tag;
  const isList = Tag === "ul" || Tag === "ol";

  let content = children;
  if (divider && !asChild) {
    const items = React.Children.toArray(children).filter(Boolean);
    const DividerTag = isList ? "li" : "div";
    content = items.flatMap((child, i) =>
      i === 0
        ? [child]
        : [
            divider === true ? (
              <DividerTag
                key={`stack-divider-${i}`}
                data-slot="stack-divider"
                aria-hidden="true"
                role={isList ? "none" : undefined}
                // An empty, self-stretched item with a top and a left hairline: in a column it is a
                // horizontal rule, in a row a vertical one, so it follows responsive directions.
                className="shrink-0 self-stretch border-t border-l border-border"
              />
            ) : (
              <React.Fragment key={`stack-divider-${i}`}>{divider}</React.Fragment>
            ),
            child,
          ],
    );
  }

  return (
    <Comp
      data-slot="stack"
      className={cn("flex min-w-0", isList && "list-none", r.className, className)}
      style={{ ...r.style, ...style }}
      {...props}
    >
      {content}
    </Comp>
  );
}

/** A horizontal Stack, centred on the cross axis. */
export function HStack({ align = "center", ...props }: Omit<StackProps, "direction">) {
  return <Stack data-slot="hstack" direction="row" align={align} {...props} />;
}

/** A vertical Stack (the Stack default, named for readability next to HStack). */
export function VStack(props: Omit<StackProps, "direction">) {
  return <Stack data-slot="vstack" direction="column" {...props} />;
}
