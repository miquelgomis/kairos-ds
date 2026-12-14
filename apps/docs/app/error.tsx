"use client";

import { Button } from "@kairos-ds/ui";
import Link from "next/link";
import { useEffect } from "react";

/** A render error inside a page. The layout (header, sidebar) is still standing, so this stays small. */
export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="mx-auto grid max-w-[44rem] justify-items-start gap-5 px-5 py-16 sm:px-8">
      <svg viewBox="0 0 26 26" className="size-14" aria-hidden="true" focusable="false">
        {/* The K with its wedge knocked loose. */}
        <rect width="9" height="26" rx="2" fill="var(--foreground)" />
        <path d="M13 16 L16.5 3.5 L28.5 3.5 Z" fill="var(--highlight)" transform="rotate(14 20 10)" />
        <path d="M10.5 14 A13 12 0 0 1 23.5 26 L10.5 26 Z" fill="var(--sun)" />
      </svg>
      <h1 className="font-display text-heading-2 tracking-[-0.04em] text-balance">This page broke while loading</h1>
      <p className="max-w-[60ch] text-body-lg text-pretty text-muted-foreground">
        It is not something you did. Try again; if it keeps happening, open an issue on GitHub with the reference below.
      </p>
      {error.digest ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 rounded-lg border border-border px-3 py-2.5 text-caption">
          <dt className="text-muted-foreground">Reference</dt>
          <dd className="font-mono select-all">{error.digest}</dd>
        </dl>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={reset}>Try again</Button>
        <Button asChild variant="outline">
          <Link href="/docs">Go to the docs</Link>
        </Button>
      </div>
    </div>
  );
}
