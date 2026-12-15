import * as React from "react";
import { cn } from "./cn.ts";

/**
 * A small Markdown renderer with no dependencies, for components in the root
 * entry that show short user-written text (incident updates, postmortems):
 * paragraphs, line breaks, "-" and "1." lists, **bold**, _italic_, `code`
 * and [links](https://…). Everything else stays as typed. Raw HTML is never
 * rendered. For full GitHub-flavoured Markdown, pass `<Markdown>` from
 * `@kairos-ds/ui/code` through the component's `renderMarkdown` prop.
 */
export function BasicMarkdown({ children, className, ...props }: Omit<React.ComponentProps<"div">, "children"> & { children: string }) {
  return (
    <div data-slot="markdown" data-renderer="basic" className={cn("grid gap-3 text-body text-foreground", className)} {...props}>
      {blocks(children)}
    </div>
  );
}

/** Allow web, mail, phone and relative links; drop javascript:, data: and the rest. */
function safeHref(url: string): string | undefined {
  const value = url.trim();
  if (/^(https?:|mailto:|tel:|#|\/|\.\/|\.\.\/)/i.test(value)) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return undefined;
  return value;
}

const LIST_ITEM = /^\s*(?:[-*+]|(\d+)[.)])\s+(.*)$/;

function blocks(source: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const paragraphs = source.replace(/\r\n?/g, "\n").split(/\n\s*\n/);
  paragraphs.forEach((chunk, i) => {
    const lines = chunk.split("\n").filter((l) => l.trim() !== "");
    if (!lines.length) return;
    if (lines.every((l) => LIST_ITEM.test(l))) {
      const ordered = LIST_ITEM.exec(lines[0]!)![1] !== undefined;
      const items = lines.map((l, j) => (
        <li key={j} className="pl-1">
          {inline(LIST_ITEM.exec(l)![2]!)}
        </li>
      ));
      out.push(
        ordered ? (
          <ol key={i} className="grid list-decimal gap-1.5 pl-6 marker:font-mono marker:text-code marker:text-muted-foreground">
            {items}
          </ol>
        ) : (
          <ul key={i} className="grid list-disc gap-1.5 pl-5 marker:text-muted-foreground">
            {items}
          </ul>
        ),
      );
      return;
    }
    out.push(
      <p key={i} className="text-pretty">
        {lines.map((l, j) => (
          <React.Fragment key={j}>
            {j ? <br /> : null}
            {inline(l)}
          </React.Fragment>
        ))}
      </p>,
    );
  });
  return out;
}

const INLINE = /`([^`]+)`|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*\s][^*]*)\*|_([^_\s][^_]*)_|\[([^\]]+)\]\(([^)\s]+)\)/g;

function inline(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = m.index;
    if (m[1] !== undefined) {
      out.push(
        <code key={key} className="rounded-xs bg-foreground/10 px-1 py-px font-mono text-[0.875em]">
          {m[1]}
        </code>,
      );
    } else if (m[2] !== undefined || m[3] !== undefined) {
      out.push(
        <strong key={key} className="font-semibold text-foreground">
          {inline(m[2] ?? m[3]!)}
        </strong>,
      );
    } else if (m[4] !== undefined || m[5] !== undefined) {
      out.push(<em key={key}>{inline(m[4] ?? m[5]!)}</em>);
    } else {
      const href = safeHref(m[7]!);
      const external = !!href && /^(https?:)?\/\//i.test(href);
      out.push(
        href ? (
          <a
            key={key}
            href={href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="rounded-xs font-medium text-foreground underline decoration-primary decoration-2 underline-offset-4 transition-[text-decoration-thickness] motion-hover hover:decoration-[3px] focus-ring"
          >
            {inline(m[6]!)}
            {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
          </a>
        ) : (
          <React.Fragment key={key}>{inline(m[6]!)}</React.Fragment>
        ),
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
