import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@kairos-ds/ui";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { allPages } from "../../../lib/docs";
import { Shape, type Family } from "../../_components/parts";

const tile: Record<Family, string> = { core: "bg-tile", agent: "bg-highlight", kits: "bg-sun" };

/** Page title block. `overline` is a small sentence-case tag (a breadcrumb-like context), never uppercase. */
export function PageHeader({
  overline,
  title,
  lead,
  family,
  children,
}: {
  overline: string;
  title: string;
  lead: ReactNode;
  /** Show the family tile (component pages). */
  family?: Family;
  children?: ReactNode;
}) {
  return (
    <header className="max-w-[48rem]">
      <p className="text-body-sm text-muted-foreground">{overline}</p>
      <div className="mt-4 flex items-center gap-4">
        {family ? (
          <span className={`grid size-14 shrink-0 place-items-center rounded-2xl ${tile[family]}`} aria-hidden="true">
            <Shape kind={family} className="size-7" color={family === "core" ? "var(--highlight)" : "var(--highlight-foreground)"} />
          </span>
        ) : null}
        <h1 className="min-w-0 font-display text-[clamp(1.75rem,8vw,4.25rem)] leading-[0.95] font-bold tracking-[-0.045em] text-balance">{breakable(title)}</h1>
      </div>
      <p className="mt-5 max-w-[60ch] text-body-lg text-pretty text-muted-foreground">{lead}</p>
      {children ? <div className="mt-6 flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-16 max-w-[48rem] scroll-mt-8">
      <h2 id={id} className="font-display text-heading-2">
        <a href={`#${id}`} className="rounded-md focus-ring hover:text-primary">
          {title}
        </a>
      </h2>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 text-body text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground">{children}</div>
    </section>
  );
}

/** A docs table: rounded card, Kairos Table inside, sentence-case headers. */
export function DataTable({ head, rows, caption, widths }: { head: string[]; rows: ReactNode[][]; caption?: string; widths?: string[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card px-2">
      <Table className={`min-w-[34rem] ${widths ? "table-fixed" : ""}`}>
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        {widths ? (
          <colgroup>
            {widths.map((w, i) => (
              <col key={i} style={{ width: w }} />
            ))}
          </colgroup>
        ) : null}
        <TableHeader>
          <TableRow>
            {head.map((h) => (
              <TableHead key={h} scope="col">{h}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={i}>
              {row.map((cell, j) => (
                <TableCell key={j} className={`align-top whitespace-normal ${j === 0 ? "text-foreground" : "text-muted-foreground"}`}>
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return <code className="rounded-xs bg-muted px-1.5 py-0.5 font-mono text-[0.8125em] text-foreground [overflow-wrap:anywhere]">{children}</code>;
}

/** A value chip for props tables: pink for defaults. */
export function Chip({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return (
    <code className={`inline-block max-w-full rounded-md px-1.5 py-0.5 font-mono text-[0.75rem] break-words ${strong ? "bg-highlight text-highlight-foreground" : "bg-muted text-foreground"}`}>
      {children}
    </code>
  );
}

export function Pager({ href }: { href: string }) {
  const index = allPages.findIndex((p) => p.href === href);
  const prev = index > 0 ? allPages[index - 1] : undefined;
  const next = index >= 0 && index < allPages.length - 1 ? allPages[index + 1] : undefined;
  const card =
    "group grid min-w-0 rounded-2xl border border-border p-4 transition-[translate,box-shadow,border-color] motion-hover focus-ring hover:-translate-y-0.5 hover:border-foreground hover:shadow-md";
  // Long PascalCase names ("BookingCalendarTimeline") wrap between words, then anywhere; one column on phones.
  const name = "mt-1 font-display text-heading-4 text-balance [overflow-wrap:anywhere]";
  return (
    <nav aria-label="Previous and next pages" className="mt-24 grid max-w-[48rem] grid-cols-1 gap-3 sm:grid-cols-2">
      {prev ? (
        <Link href={prev.href} rel="prev" className={card}>
          <span className="text-caption text-muted-foreground">Previous</span>
          <span className={name}>{breakable(prev.title)}</span>
        </Link>
      ) : (
        <span className="max-sm:hidden" />
      )}
      {next ? (
        <Link href={next.href} rel="next" className={`${card} sm:justify-items-end sm:text-right`}>
          <span className="text-caption text-muted-foreground">Next</span>
          <span className={name}>{breakable(next.title)}</span>
        </Link>
      ) : null}
    </nav>
  );
}

/** Lets long component names wrap between their words: "Payment·Method·Picker", never "PaymentMethodPi·cker". */
function breakable(title: ReactNode): ReactNode {
  if (typeof title !== "string" || !/[a-z][A-Z]/.test(title)) return title;
  return title.split(/(?<=[a-z])(?=[A-Z])/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 ? <wbr /> : null}
      {part}
    </Fragment>
  ));
}
