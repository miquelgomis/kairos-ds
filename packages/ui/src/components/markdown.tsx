"use client";

import { isExternalUrl, sanitizeUrl } from "../lib/url.ts";
import * as React from "react";
import ReactMarkdown, { defaultUrlTransform, type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "../lib/cn.ts";
import { omit } from "../lib/omit.ts";
import { CodeBlock, type CodeBlockLabels } from "./code-block.tsx";

/* -------------------------------------------------------------------------- */
/* Streaming repair                                                           */
/* -------------------------------------------------------------------------- */

const FENCE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * Close what a model has opened but not yet finished, so a half-streamed
 * answer renders as it will look when complete instead of flashing raw
 * syntax: unclosed code fences, inline code, bold, italic, strikethrough,
 * half-written links and images, and table rows still arriving.
 */
export function completeMarkdown(text: string): string {
  const lines = text.split("\n");
  let fence: string | null = null;
  let lastBlockStart = 0;
  for (let i = 0; i < lines.length; i++) {
    const match = FENCE.exec(lines[i]!);
    if (fence) {
      if (match && match[1]![0] === fence[0] && match[1]!.length >= fence.length && lines[i]!.trim() === match[1]) fence = null;
    } else if (match) {
      fence = match[1]!;
    }
    if (!fence && lines[i]!.trim() === "") lastBlockStart = i + 1;
  }
  // Inside an open fence: close it and leave the code alone.
  if (fence) return `${text}\n${fence}`;

  const head = lines.slice(0, lastBlockStart);
  let block = lines.slice(lastBlockStart);

  // Tables: show only complete rows, and only once the delimiter row exists.
  const isRow = (l: string) => /^\s*\|/.test(l);
  const last = block.at(-1) ?? "";
  if (isRow(last) && !/\|\s*$/.test(last)) block = block.slice(0, -1);
  if (block.filter(isRow).length === 1 && isRow(block.at(-1) ?? "")) block = block.slice(0, -1);

  let tail = block.join("\n");

  // Half-written images disappear until complete; half-written links show their text.
  tail = tail.replace(/!\[[^\]]*(\]\([^)]*)?$/, "");
  tail = tail.replace(/\[([^\]]*)\]\([^)]*$/, "$1");
  tail = tail.replace(/\[([^\]]*)$/, (whole, inner: string, offset: number) =>
    // keep task-list boxes like "- [ " intact
    /^\s*([-*+]|\d+\.)\s*$/.test(tail.slice(tail.lastIndexOf("\n", offset) + 1, offset)) ? whole : inner,
  );

  // Inline markers, scanned outside code spans.
  const stack: string[] = [];
  let codeRun = 0;
  for (let i = 0; i < tail.length; ) {
    const ch = tail[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === "`") {
      let n = 0;
      while (tail[i + n] === "`") n++;
      if (!codeRun) codeRun = n;
      else if (n === codeRun) codeRun = 0;
      i += n;
      continue;
    }
    if (codeRun) {
      i++;
      continue;
    }
    const lineStart = i === 0 || tail[i - 1] === "\n";
    const marker = tail.startsWith("**", i) ? "**" : tail.startsWith("~~", i) ? "~~" : ch === "*" ? "*" : null;
    if (!marker) {
      i++;
      continue;
    }
    // A "* " at the start of a line is a bullet, not emphasis.
    if (marker === "*" && lineStart && tail[i + 1] === " ") {
      i++;
      continue;
    }
    const before = tail[i - 1] ?? " ";
    const after = tail[i + marker.length] ?? "";
    const open = stack.lastIndexOf(marker);
    if (open !== -1 && !/\s/.test(before)) stack.splice(open, 1);
    else if (after && !/\s/.test(after)) stack.push(marker);
    i += marker.length;
  }

  if (codeRun) {
    const ticks = "`".repeat(codeRun);
    tail = tail.endsWith(ticks) ? tail.slice(0, -codeRun) : `${tail}${ticks}`;
  }
  for (const marker of stack.reverse()) {
    tail = tail.endsWith(marker) ? tail.slice(0, -marker.length) : `${tail.trimEnd()}${marker}`;
  }
  // A marker that arrived with nothing after it yet.
  tail = tail.replace(/(^|\s)(\*\*|~~|\*)$/, "$1");

  return [...head, tail].join("\n");
}

/* -------------------------------------------------------------------------- */
/* Rendering                                                                  */
/* -------------------------------------------------------------------------- */

const SAFE_PROTOCOL = /^(https?:|mailto:|tel:|#|\/|\.\/|\.\.\/)/i;

/** Allow web, mail and relative links; drop javascript:, data: and the rest. */
export function safeUrl(url: string): string | undefined {
  const clean = sanitizeUrl(url);
  if (clean === null) return undefined;
  const value = defaultUrlTransform(clean);
  if (!value) return undefined;
  if (SAFE_PROTOCOL.test(value) || !/^[a-z][a-z0-9+.-]*:/i.test(value)) return value;
  return undefined;
}

const isExternal = (href?: string) => isExternalUrl(href);

type El<T extends keyof React.JSX.IntrinsicElements> = React.ComponentProps<T> & ExtraProps;

export interface MarkdownLabels {
  /** After external links, for screen readers. */
  newTab: string;
  /** Before a task-list item, by state. */
  done: string;
  todo: string;
  /** Name of the scrolling table region. */
  table: string;
  /** Passed to every fenced CodeBlock. */
  codeBlock?: Partial<CodeBlockLabels>;
}

export const defaultMarkdownLabels: MarkdownLabels = {
  newTab: " (opens in a new tab)",
  done: "Done:",
  todo: "To do:",
  table: "Table",
};

const MarkdownLabelsContext = React.createContext<MarkdownLabels>(defaultMarkdownLabels);

/** Pull the fence's info string ("tsx title=\"a.ts\" {3-4}") into CodeBlock props. */
function parseMeta(meta: string | undefined) {
  if (!meta) return {};
  const filename = /(?:title|filename|file)=(?:"([^"]+)"|'([^']+)'|(\S+))/.exec(meta);
  const lines = /\{([\d,\s-]+)\}/.exec(meta);
  return {
    filename: filename ? filename[1] ?? filename[2] ?? filename[3] : undefined,
    highlightLines: lines ? lines[1] : undefined,
    showLineNumbers: /\bshowLineNumbers\b|\blineNumbers\b/.test(meta) || undefined,
  };
}

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** react-markdown hands every renderer the hast `node`; it isn't a DOM attribute. */
const dom = <P extends { node?: unknown }>(props: P) => omit(props, ["node"]);

const baseComponents: Components = {
  h1: ({ className, ...p }: El<"h1">) => <h1 className={cn("mt-8 font-display text-heading-2 text-balance text-foreground first:mt-0", className)} {...dom(p)} />,
  h2: ({ className, ...p }: El<"h2">) => <h2 className={cn("mt-7 font-display text-heading-3 text-balance text-foreground first:mt-0", className)} {...dom(p)} />,
  h3: ({ className, ...p }: El<"h3">) => <h3 className={cn("mt-6 font-display text-heading-4 text-foreground first:mt-0", className)} {...dom(p)} />,
  h4: ({ className, ...p }: El<"h4">) => <h4 className={cn("mt-5 text-label text-foreground first:mt-0", className)} {...dom(p)} />,
  h5: ({ className, ...p }: El<"h5">) => <h5 className={cn("mt-5 text-label text-muted-foreground first:mt-0", className)} {...dom(p)} />,
  h6: ({ className, ...p }: El<"h6">) => <h6 className={cn("mt-5 text-overline text-muted-foreground first:mt-0", className)} {...dom(p)} />,
  p: ({ className, ...p }: El<"p">) => <p className={cn("text-pretty", className)} {...dom(p)} />,
  strong: ({ className, ...p }: El<"strong">) => <strong className={cn("font-semibold text-foreground", className)} {...dom(p)} />,
  a: function MarkdownLink({ className, href, children, ...p }: El<"a">) {
    const labels = React.useContext(MarkdownLabelsContext);
    const external = isExternal(href);
    return (
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={cn(
          // the link is the reader's action: the same fat underline as Button variant="link"
          "rounded-xs font-medium text-foreground underline decoration-primary decoration-2 underline-offset-4 transition-[text-decoration-thickness] motion-hover hover:decoration-[3px] focus-ring",
          className,
        )}
        {...dom(p)}
      >
        {children}
        {external ? <span className="sr-only">{labels.newTab}</span> : null}
      </a>
    );
  },
  ul: ({ className, ...p }: El<"ul">) => (
    <ul className={cn("grid gap-1.5 ps-5 marker:text-muted-foreground list-disc [&.contains-task-list]:list-none [&.contains-task-list]:ps-0", className)} {...dom(p)} />
  ),
  ol: ({ className, ...p }: El<"ol">) => (
    <ol className={cn("grid list-decimal gap-1.5 ps-6 marker:font-mono marker:text-code marker:text-muted-foreground", className)} {...dom(p)} />
  ),
  li: ({ className, ...p }: El<"li">) => <li className={cn("ps-1 [&>ul]:mt-1.5 [&>ol]:mt-1.5", className?.includes("task-list-item") && "flex items-start gap-2 ps-0", className)} {...dom(p)} />,
  input: function MarkdownTask({ type, checked }: El<"input">) {
    const labels = React.useContext(MarkdownLabelsContext);
    if (type !== "checkbox") return null;
    // Task-list boxes are read-only marks; the state is spoken as words.
    return (
      <span
        data-slot="markdown-task"
        data-state={checked ? "checked" : "unchecked"}
        className={cn(
          "mt-[0.3em] inline-grid size-4 shrink-0 place-content-center rounded-sm border",
          checked ? "border-foreground bg-foreground text-background" : "border-input",
        )}
      >
        {checked ? (
          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
        ) : null}
        <span className="sr-only">{checked ? labels.done : labels.todo}</span>
      </span>
    );
  },
  blockquote: ({ className, ...p }: El<"blockquote">) => (
    <blockquote className={cn("border-s-4 border-foreground/15 ps-4 text-muted-foreground", className)} {...dom(p)} />
  ),
  hr: ({ className, ...p }: El<"hr">) => <hr className={cn("mx-auto my-4 h-1.5 w-12 rounded-full border-0 bg-foreground/15", className)} {...dom(p)} />,
  code: ({ className, ...p }: El<"code">) => (
    <code className={cn("rounded-xs bg-foreground/10 px-1 py-px font-mono text-[0.875em]", className)} {...dom(p)} />
  ),
  pre: function MarkdownCode({ node, children }: El<"pre">) {
    const labels = React.useContext(MarkdownLabelsContext);
    const code = React.Children.toArray(children)[0];
    const props = React.isValidElement<{ className?: string; children?: React.ReactNode }>(code) ? code.props : {};
    const language = /language-([\w+#.-]+)/.exec(props.className ?? "")?.[1] ?? "text";
    const first = node?.children[0];
    const meta = first && "data" in first ? (first.data as { meta?: string } | undefined)?.meta : undefined;
    return <CodeBlock className="my-1" code={textOf(props.children)} language={language} labels={labels.codeBlock} {...parseMeta(meta)} />;
  },
  table: function MarkdownTable({ className, ...p }: El<"table">) {
    const labels = React.useContext(MarkdownLabelsContext);
    return (
      <div data-slot="markdown-table" role="region" aria-label={labels.table} tabIndex={0} className="overflow-x-auto rounded-lg border border-border focus-ring">
        <table className={cn("w-full border-collapse text-body-sm", className)} {...dom(p)} />
      </div>
    );
  },
  thead: ({ className, ...p }: El<"thead">) => <thead className={cn("bg-raised", className)} {...dom(p)} />,
  th: ({ className, ...p }: El<"th">) => (
    <th className={cn("border-b border-border px-3 py-2 text-start text-caption font-semibold text-muted-foreground [&[align=center]]:text-center [&[align=right]]:text-right", className)} {...dom(p)} />
  ),
  td: ({ className, ...p }: El<"td">) => (
    <td className={cn("border-b border-border px-3 py-2 align-top tabular-nums [tr:last-child>&]:border-b-0 [&[align=center]]:text-center [&[align=right]]:text-right", className)} {...dom(p)} />
  ),
  img: ({ className, alt = "", ...p }: El<"img">) => (
    <img alt={alt} loading="lazy" className={cn("max-w-full rounded-lg border border-border", className)} {...dom(p)} />
  ),
  del: ({ className, ...p }: El<"del">) => <del className={cn("text-muted-foreground", className)} {...dom(p)} />,
  sup: ({ className, ...p }: El<"sup">) => <sup className={cn("text-[0.7em] tabular-nums [&_a]:no-underline [&_a]:rounded-full [&_a]:bg-foreground/10 [&_a]:px-1", className)} {...dom(p)} />,
  section: ({ className, ...p }: El<"section">) => (
    <section className={cn("[&[data-footnotes]]:mt-6 [&[data-footnotes]]:border-t [&[data-footnotes]]:border-border [&[data-footnotes]]:pt-4 [&[data-footnotes]]:text-body-sm [&[data-footnotes]]:text-muted-foreground", className)} {...dom(p)} />
  ),
};

const remarkPlugins = [remarkGfm];

interface HastNode {
  type: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

/** Renames the footnote heading's fixed "footnote-label" id, and the references to it, to this instance's own id. */
function footnoteLabelId(options: { id: string }) {
  const walk = (node: HastNode) => {
    const p = node.properties;
    if (p) {
      if (p.id === "footnote-label") p.id = options.id;
      if (Array.isArray(p.ariaDescribedBy)) p.ariaDescribedBy = p.ariaDescribedBy.map((v) => (v === "footnote-label" ? options.id : v));
    }
    node.children?.forEach(walk);
  };
  return (tree: HastNode) => walk(tree);
}

export interface MarkdownProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The Markdown source. */
  children: string;
  /** True while the text is still arriving: incomplete syntax is closed before rendering. */
  streaming?: boolean;
  /** Override how any element renders, e.g. `{ a: MyLink }`. */
  components?: Components;
  /** Every string, for translation. Defaults in defaultMarkdownLabels. */
  labels?: Partial<MarkdownLabels>;
}

/**
 * An agent's answer, typeset in Kairos: GitHub-flavoured Markdown with code
 * fences rendered by CodeBlock, scrollable tables, task lists and safe
 * links. Raw HTML is never rendered. While streaming, half-finished syntax
 * is closed first, so text never flashes asterisks or a runaway code block.
 */
export function Markdown({ children, streaming = false, components, labels: labelsProp, className, ...props }: MarkdownProps) {
  const labels = React.useMemo(() => ({ ...defaultMarkdownLabels, ...labelsProp }), [labelsProp]);
  const source = streaming ? completeMarkdown(children) : children;
  const merged = React.useMemo(() => (components ? { ...baseComponents, ...components } : baseComponents), [components]);
  // Footnote ids are per instance: two answers with [^1] must not share "fn-1" or jump to each other's notes.
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { remarkRehypeOptions, rehypePlugins } = React.useMemo(() => {
    const clobberPrefix = `user-content-${uid}-`;
    return {
      remarkRehypeOptions: { clobberPrefix },
      rehypePlugins: [[footnoteLabelId, { id: `${clobberPrefix}footnote-label` }]] as React.ComponentProps<typeof ReactMarkdown>["rehypePlugins"],
    };
  }, [uid]);
  return (
    <div
      data-slot="markdown"
      data-streaming={streaming || undefined}
      className={cn("grid gap-3 text-body text-foreground [&_li>p]:inline", className)}
      {...props}
    >
      <MarkdownLabelsContext value={labels}>
        <ReactMarkdown remarkPlugins={remarkPlugins} remarkRehypeOptions={remarkRehypeOptions} rehypePlugins={rehypePlugins} components={merged} urlTransform={(url) => safeUrl(url)} skipHtml>
          {source}
        </ReactMarkdown>
      </MarkdownLabelsContext>
    </div>
  );
}
