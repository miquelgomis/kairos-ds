import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

/**
 * Long-form styling for HTML you do not control: CMS bodies, Markdown output,
 * help articles, changelogs. Rhythm comes from em-based margins, so the three
 * sizes stay in proportion. Anything inside `.not-prose` is left alone, so
 * components can sit in the middle of an article.
 *
 * Prose only styles; it never sanitizes. Run HTML you did not write (CMS,
 * imports, Markdown output) through a sanitizer such as DOMPurify before
 * passing it to dangerouslySetInnerHTML.
 */
export const proseVariants = cva(
  [
    "min-w-0 text-foreground [overflow-wrap:break-word]",
    // rhythm (direct children only: CMS output is flat)
    "[&>*]:mt-0 [&>*+*]:mt-[1.25em] [&>:is(h2)]:mt-[2em] [&>:is(h3)]:mt-[1.75em] [&>:is(h4)]:mt-[1.5em] [&>:is(h1,h2,h3,h4)+*]:mt-[0.75em] [&>hr]:my-[2.5em]",
    // headings
    "[&_:is(h1,h2,h3,h4):not(.not-prose_*)]:font-display",
    "[&_h1:not(.not-prose_*)]:text-heading-1 [&_h1:not(.not-prose_*)]:text-balance",
    "[&_h2:not(.not-prose_*)]:text-heading-2 [&_h2:not(.not-prose_*)]:text-balance",
    "[&_h3:not(.not-prose_*)]:text-heading-3 [&_h3:not(.not-prose_*)]:text-balance",
    "[&_h4:not(.not-prose_*)]:text-heading-4",
    "[&_:is(h1,h2,h3,h4):not(.not-prose_*)]:scroll-mt-[calc(var(--kairos-header-height,0px)+--spacing(6))]",
    // inline
    "[&_a:not(.not-prose_*)]:font-medium [&_a:not(.not-prose_*)]:underline [&_a:not(.not-prose_*)]:decoration-primary [&_a:not(.not-prose_*)]:decoration-2 [&_a:not(.not-prose_*)]:underline-offset-4",
    "[&_a:not(.not-prose_*):hover]:decoration-[3px] [&_a:not(.not-prose_*):focus-visible]:rounded-xs [&_a:not(.not-prose_*):focus-visible]:outline-2 [&_a:not(.not-prose_*):focus-visible]:outline-offset-2 [&_a:not(.not-prose_*):focus-visible]:outline-ring",
    "[&_strong:not(.not-prose_*)]:font-semibold",
    "[&_:not(pre)>code:not(.not-prose_*)]:rounded-xs [&_:not(pre)>code:not(.not-prose_*)]:bg-foreground/10 [&_:not(pre)>code:not(.not-prose_*)]:px-[0.3em] [&_:not(pre)>code:not(.not-prose_*)]:py-[0.1em] [&_:not(pre)>code:not(.not-prose_*)]:font-mono [&_:not(pre)>code:not(.not-prose_*)]:text-[0.875em]",
    "[&_kbd:not(.not-prose_*)]:rounded-sm [&_kbd:not(.not-prose_*)]:border [&_kbd:not(.not-prose_*)]:border-input [&_kbd:not(.not-prose_*)]:shadow-xs [&_kbd:not(.not-prose_*)]:px-[0.35em] [&_kbd:not(.not-prose_*)]:font-mono [&_kbd:not(.not-prose_*)]:text-[0.8em]",
    "[&_mark:not(.not-prose_*)]:rounded-xs [&_mark:not(.not-prose_*)]:bg-highlight [&_mark:not(.not-prose_*)]:px-[0.1em] [&_mark:not(.not-prose_*)]:text-highlight-foreground",
    // lists
    "[&_ul:not(.not-prose_*)]:list-disc [&_ol:not(.not-prose_*)]:list-decimal [&_:is(ul,ol):not(.not-prose_*)]:ps-[1.5em]",
    "[&_li:not(.not-prose_*)]:ps-[0.25em] [&_li+li:not(.not-prose_*)]:mt-[0.4em] [&_li>:is(ul,ol):not(.not-prose_*)]:mt-[0.4em]",
    "[&_li:not(.not-prose_*)]:marker:text-muted-foreground [&_ol>li:not(.not-prose_*)]:marker:font-semibold [&_ol>li:not(.not-prose_*)]:marker:tabular-nums",
    "[&_dt:not(.not-prose_*)]:font-semibold [&_dd:not(.not-prose_*)]:mt-[0.25em] [&_dd:not(.not-prose_*)]:ps-[1.5em] [&_dd:not(.not-prose_*)]:text-muted-foreground",
    // blocks
    "[&_blockquote:not(.not-prose_*)]:border-s-2 [&_blockquote:not(.not-prose_*)]:border-foreground [&_blockquote:not(.not-prose_*)]:ps-[1em] [&_blockquote:not(.not-prose_*)]:text-[1.125em] [&_blockquote:not(.not-prose_*)]:text-foreground",
    "[&_pre:not(.not-prose_*)]:overflow-x-auto [&_pre:not(.not-prose_*)]:rounded-xl [&_pre:not(.not-prose_*)]:bg-ink [&_pre:not(.not-prose_*)]:p-4 [&_pre:not(.not-prose_*)]:font-mono [&_pre:not(.not-prose_*)]:text-code [&_pre:not(.not-prose_*)]:text-ink-foreground",
    "[&_hr:not(.not-prose_*)]:border-border",
    "[&_img:not(.not-prose_*)]:h-auto [&_img:not(.not-prose_*)]:max-w-full [&_img:not(.not-prose_*)]:rounded-2xl",
    "[&_figcaption:not(.not-prose_*)]:mt-[0.75em] [&_figcaption:not(.not-prose_*)]:text-caption [&_figcaption:not(.not-prose_*)]:text-muted-foreground",
    // tables
    "[&_table:not(.not-prose_*)]:w-full [&_table:not(.not-prose_*)]:border-collapse [&_table:not(.not-prose_*)]:text-[0.875em]",
    "[&_th:not(.not-prose_*)]:border-b [&_th:not(.not-prose_*)]:border-rule [&_th:not(.not-prose_*)]:py-[0.5em] [&_th:not(.not-prose_*)]:pe-[1em] [&_th:not(.not-prose_*)]:text-start [&_th:not(.not-prose_*)]:font-semibold",
    "[&_td:not(.not-prose_*)]:border-b [&_td:not(.not-prose_*)]:border-border [&_td:not(.not-prose_*)]:py-[0.5em] [&_td:not(.not-prose_*)]:pe-[1em] [&_td:not(.not-prose_*)]:align-top",
  ],
  {
    variants: {
      size: {
        sm: "text-body-sm",
        md: "text-body",
        lg: "text-body-lg",
      },
      measure: {
        true: "max-w-[68ch]",
        false: "",
      },
    },
    defaultVariants: { size: "md", measure: true },
  },
);

export interface ProseProps extends React.ComponentProps<"div">, VariantProps<typeof proseVariants> {
  /** The element to render. Default "div"; "article" for a standalone piece. */
  as?: React.ElementType;
  asChild?: boolean;
}

/** Styles raw HTML or Markdown output for reading. Wrap blocks that must keep their own styles in `.not-prose`. */
export function Prose({ as: Tag = "div", asChild = false, size, measure, className, ...props }: ProseProps) {
  const Comp = asChild ? Slot : Tag;
  return <Comp data-slot="prose" data-size={size ?? "md"} className={cn(proseVariants({ size, measure }), className)} {...props} />;
}
