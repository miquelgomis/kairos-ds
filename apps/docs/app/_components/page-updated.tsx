"use client";

import { usePathname } from "next/navigation";

/** "Page updated …" in the site footer, for hand-written docs pages that do not print their own date. */
export function PageUpdated({ dates }: { dates: Record<string, { iso: string; label: string }> }) {
  const d = dates[usePathname() ?? ""];
  if (!d) return null;
  return (
    <p className="text-caption text-muted-foreground">
      Page updated <time dateTime={d.iso}>{d.label}</time>
    </p>
  );
}
