"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion.tsx";

export interface FaqEntry {
  question: string;
  answer: React.ReactNode;
  /** Plain-text answer for structured data, when `answer` is not a string. */
  answerText?: string;
  /** Stable id; also the URL fragment that opens this answer. */
  id?: string;
}

/** FAQPage structured data (schema.org) for search engines and agents. */
export function faqJsonLd(entries: readonly FaqEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries
      .map((entry) => ({ entry, text: entry.answerText ?? (typeof entry.answer === "string" ? entry.answer : undefined) }))
      .filter((item): item is { entry: FaqEntry; text: string } => !!item.text)
      .map(({ entry, text }) => ({
        "@type": "Question",
        name: entry.question,
        acceptedAnswer: { "@type": "Answer", text },
      })),
  };
}

/** Emits FAQPage JSON-LD. Escapes "<" so answer text can never close the script. */
export function FaqStructuredData({ entries }: { entries: readonly FaqEntry[] }) {
  const json = JSON.stringify(faqJsonLd(entries)).replace(/</g, "\\u003c");
  return <script type="application/ld+json" data-slot="faq-structured-data" dangerouslySetInnerHTML={{ __html: json }} />;
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}

export interface FaqProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Render these entries as the list. Or compose FaqList and FaqItem yourself. */
  items?: readonly FaqEntry[];
  /** Emit FAQPage JSON-LD from `items`. Default false. */
  structuredData?: boolean;
  /** layout: stacked puts the heading above; split puts it in a left column on wide screens. */
  layout?: "stacked" | "split";
  contained?: boolean;
}

/** Frequently asked questions, as an accordion. Answers open by URL fragment, so they can be linked to. */
export function Faq({ items, structuredData = false, layout = "stacked", contained = true, className, children, ...props }: FaqProps) {
  return (
    <section
      data-slot="faq"
      data-layout={layout}
      className={cn("@container/faq w-full py-16 text-foreground @3xl/faq:py-24", className)}
      {...props}
    >
      <div
        className={cn(
          "grid gap-8 px-5 @3xl/faq:px-8",
          contained && (layout === "split" ? "mx-auto max-w-7xl" : "mx-auto max-w-3xl"),
          layout === "split" && "@4xl/faq:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @4xl/faq:gap-16",
        )}
      >
        {children}
        {items ? <FaqList items={items} /> : null}
      </div>
      {structuredData && items ? <FaqStructuredData entries={items} /> : null}
    </section>
  );
}

export function FaqHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="faq-header" className={cn(
        "grid content-start gap-4",
        // in the split layout the header stays in view beside the long list, under any sticky site header
        "@4xl/faq:in-data-[layout=split]:sticky @4xl/faq:in-data-[layout=split]:top-[calc(var(--kairos-header-height,0px)+--spacing(6))] @4xl/faq:in-data-[layout=split]:self-start",
        className,
      )} {...props} />;
}

export function FaqTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 data-slot="faq-title" className={cn("font-display text-heading-2 tracking-[-0.04em] text-balance @3xl/faq:text-[2.75rem] @3xl/faq:leading-none", className)} {...props} />;
}

export function FaqDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="faq-description" className={cn("max-w-[52ch] text-pretty text-body text-muted-foreground", className)} {...props} />;
}

export interface FaqListProps extends Omit<React.ComponentProps<typeof Accordion>, "type" | "value" | "defaultValue" | "onValueChange"> {
  items?: readonly FaqEntry[];
  defaultValue?: string[];
}

/** The accordion. Several answers may be open at once; one opens from the URL fragment. */
export function FaqList({ items, defaultValue, className, children, ...props }: FaqListProps) {
  const [value, setValue] = React.useState<string[]>(defaultValue ?? []);

  React.useEffect(() => {
    const open = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (!hash) return;
      const el = document.getElementById(hash);
      if (el?.getAttribute("data-slot") !== "faq-item") return;
      setValue((current) => (current.includes(hash) ? current : [...current, hash]));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  return (
    <Accordion
      type="multiple"
      value={value}
      onValueChange={setValue}
      data-slot="faq-list"
      className={cn("border-t border-border", className)}
      {...props}
    >
      {items?.map((entry) => (
        <FaqItem key={entry.id ?? entry.question} id={entry.id} question={entry.question}>
          {entry.answer}
        </FaqItem>
      ))}
      {children}
    </Accordion>
  );
}

export interface FaqItemProps extends Omit<React.ComponentProps<typeof AccordionItem>, "value"> {
  question: React.ReactNode;
  /** Defaults to a slug of the question when it is a string. */
  id?: string;
}

export function FaqItem({ question, id, className, children, ...props }: FaqItemProps) {
  const fallback = React.useId();
  const value = id ?? (typeof question === "string" ? slugify(question) : fallback);
  return (
    <AccordionItem id={value} value={value} data-slot="faq-item" className={cn("scroll-mt-[calc(var(--kairos-header-height,0px)+--spacing(6))]", className)} {...props}>
      <AccordionTrigger className="py-5 text-left font-display text-heading-4">{question}</AccordionTrigger>
      <AccordionContent className="max-w-[65ch] pb-5 text-body text-pretty text-muted-foreground [&_a]:rounded-xs [&_a]:text-foreground [&_a]:underline [&_a]:decoration-primary [&_a]:decoration-2 [&_a]:underline-offset-4 [&_p+p]:mt-3">
        {children}
      </AccordionContent>
    </AccordionItem>
  );
}
