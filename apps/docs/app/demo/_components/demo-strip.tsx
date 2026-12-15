import { AnnouncementBar, AnnouncementBarLink, AnnouncementBarTag } from "@kairos-ds/ui";
import Link from "next/link";

export const demos = [
  { href: "/demo/agent", label: "Support agent", kind: "Agent console" },
  { href: "/demo/admin", label: "Back office", kind: "Admin dashboard" },
  { href: "/demo/store", label: "Shop", kind: "E-commerce" },
  { href: "/demo/journal", label: "Journal", kind: "Editorial" },
] as const;

/** The band above every demo: says it's made up, and moves between the demos. */
export function DemoStrip({ current }: { current?: (typeof demos)[number]["href"] }) {
  return (
    <AnnouncementBar className="relative z-50">
      <AnnouncementBarTag>Demo</AnnouncementBarTag>
      <span>
        A made-up product built only with Kairos components. Nothing here is real.{" "}
        <nav aria-label="Demos" className="inline">
          {demos.map((d, i) => (
            <span key={d.href}>
              {i ? " · " : ""}
              {d.href === current ? (
                <strong aria-current="page">{d.label}</strong>
              ) : (
                <Link href={d.href} className="underline underline-offset-2">
                  {d.label}
                </Link>
              )}
            </span>
          ))}
        </nav>
      </span>
      <AnnouncementBarLink asChild>
        <Link href="/demo">All demos</Link>
      </AnnouncementBarLink>
    </AnnouncementBar>
  );
}
