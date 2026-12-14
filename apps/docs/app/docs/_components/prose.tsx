import Link from "next/link";
import type { ReactNode } from "react";
import { allPages } from "../../../lib/docs";

export function PageHeader({ overline, title, lead, children }: { overline: string; title: string; lead: ReactNode; children?: ReactNode }) {
  return (
    <header className="max-w-[46rem]">
      <p className="font-mono text-overline uppercase text-muted-foreground">{overline}</p>
      <h1 className="mt-3 text-heading-1 text-balance">{title}</h1>
      <p className="mt-4 text-body-lg text-muted-foreground text-pretty">{lead}</p>
      {children ? <div className="mt-6 flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-16 max-w-[46rem] scroll-mt-8">
      <h2 id={id} className="text-heading-3">
        <a href={`#${id}`} className="rounded-xs hover:underline hover:decoration-border hover:underline-offset-4">
          {title}
        </a>
      </h2>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 text-body text-muted-foreground [&_strong]:font-medium [&_strong]:text-foreground">{children}</div>
    </section>
  );
}

export function DataTable({ head, rows, caption, widths }: { head: string[]; rows: ReactNode[][]; caption?: string; widths?: string[] }) {
  return (
    <div className="overflow-x-auto">
      <table className={`w-full min-w-[34rem] border-collapse text-left text-body-sm ${widths ? "table-fixed" : ""}`}>
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        {widths ? (
          <colgroup>
            {widths.map((w, i) => (
              <col key={i} style={{ width: w }} />
            ))}
          </colgroup>
        ) : null}
        <thead>
          <tr className="border-b border-border">
            {head.map((h) => (
              <th key={h} scope="col" className="py-2 pr-6 font-mono text-overline font-normal uppercase text-muted-foreground">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border align-baseline">
              {row.map((cell, j) => (
                <td key={j} className={`py-2.5 pr-6 ${j === 0 ? "text-foreground" : "text-muted-foreground"}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return <code className="rounded-xs bg-muted px-1 py-0.5 font-mono text-[0.8125em] text-foreground [overflow-wrap:anywhere]">{children}</code>;
}

export function Pager({ href }: { href: string }) {
  const index = allPages.findIndex((p) => p.href === href);
  const prev = index > 0 ? allPages[index - 1] : undefined;
  const next = index >= 0 && index < allPages.length - 1 ? allPages[index + 1] : undefined;
  return (
    <nav aria-label="Pagination" className="mt-24 grid max-w-[46rem] grid-cols-2 gap-4 border-t border-border pt-6">
      {prev ? (
        <Link href={prev.href} className="group grid rounded-xs">
          <span className="font-mono text-overline uppercase text-muted-foreground">Previous</span>
          <span className="mt-1 text-body group-hover:underline group-hover:underline-offset-4">{prev.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={next.href} className="group grid justify-items-end rounded-xs text-right">
          <span className="font-mono text-overline uppercase text-muted-foreground">Next</span>
          <span className="mt-1 text-body group-hover:underline group-hover:underline-offset-4">{next.title}</span>
        </Link>
      ) : null}
    </nav>
  );
}
