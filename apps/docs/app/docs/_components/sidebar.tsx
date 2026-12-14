"use client";

import { cn } from "@kairos-ds/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { nav } from "../../../lib/docs";

export function Sidebar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Documentation" className="grid gap-8 text-body-sm">
      {nav.map((section) => (
        <div key={section.title}>
          <h2 className="mb-2 font-mono text-overline uppercase text-muted-foreground">{section.title}</h2>
          <ul className="grid">
            {section.items.map((item) => {
              const current = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "block border-l py-1 pl-3 transition-colors motion-hover",
                      current
                        ? "border-foreground text-foreground"
                        : "border-border text-muted-foreground hover:border-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
