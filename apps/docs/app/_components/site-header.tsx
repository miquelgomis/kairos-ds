import Link from "next/link";
import { REPO } from "../../lib/docs";
import { Logo } from "./logo";
import { Search } from "./search";

const links = [
  { href: "/docs", label: "Docs" },
  { href: "/docs/components/approval", label: "Components" },
  { href: REPO, label: "GitHub" },
];

export function SiteHeader({ className = "" }: { className?: string }) {
  return (
    <header className={`flex items-center justify-between gap-6 border-b border-border py-4 ${className}`}>
      <Link href="/" className="rounded-xs" aria-label="Kairos, home">
        <Logo />
      </Link>
      <div className="flex items-center gap-6">
        <nav aria-label="Primary" className="max-sm:hidden">
          <ul className="flex items-center gap-6 text-body-sm text-muted-foreground">
            {links.map((l) => (
              <li key={l.href}>
                <Link className="rounded-xs transition-colors motion-hover hover:text-foreground" href={l.href}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Search />
      </div>
    </header>
  );
}
