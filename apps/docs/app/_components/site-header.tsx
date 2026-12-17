"use client";

import { MobileNav, MobileNavBody, MobileNavContent, MobileNavLink, MobileNavSection, MobileNavTrigger } from "@kairos-ds/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { REPO } from "../../lib/site";
import { DisplayMenu, DisplaySettings, STORAGE_KEY } from "./display-settings";
import { KMark } from "./parts";
import { Search } from "./search";

function currentTheme(): "dark" | "light" {
  const t = document.documentElement.dataset.theme;
  if (t === "light") return "light";
  if (t === "system") return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  return "dark";
}

/** One button, two themes. Saves into the same preference as the display settings. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light" | null>(null);
  useEffect(() => setTheme(currentTheme()), []);
  const next = theme === "light" ? "dark" : "light";
  return (
    <button
      type="button"
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      onClick={() => {
        document.documentElement.dataset.theme = next;
        setTheme(next);
        try {
          const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") ?? {};
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ motion: "system", intensity: "subtle", ...saved, theme: next }));
        } catch {}
      }}
      className="grid size-9 place-items-center rounded-full border border-border text-foreground pressable focus-ring hover:border-foreground"
    >
      {/* A half-filled circle: the agent shape, split between the two themes. */}
      <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10 2 A8 8 0 0 1 10 18 Z" fill="var(--highlight)" />
      </svg>
    </button>
  );
}

const links = [
  { href: "/docs", label: "Docs", match: (p: string) => p === "/docs" || (p.startsWith("/docs/") && !p.startsWith("/docs/components") && !p.startsWith("/docs/foundations")) },
  { href: "/docs/components/button", label: "Components", match: (p: string) => p.startsWith("/docs/components") },
  { href: "/docs/foundations/color", label: "Foundations", match: (p: string) => p.startsWith("/docs/foundations") },
  { href: "/docs/agents", label: "For agents", match: (p: string) => p === "/docs/agents" },
  { href: "/demo", label: "Demos", match: (p: string) => p.startsWith("/demo") },
];

/** Phones and tablets get everything the desktop header has, behind one menu button. */
const menuLinks = [
  ...links,
  { href: "/docs/blocks", label: "Blocks", match: (p: string) => p.startsWith("/docs/blocks") },
  { href: "/changelog", label: "Changelog", match: (p: string) => p === "/changelog" },
  { href: "/about", label: "About", match: (p: string) => p.startsWith("/about") },
];

const isCurrent = (l: (typeof menuLinks)[number], pathname: string) => l.match(pathname) && !(l.label === "Docs" && (pathname === "/docs/agents" || pathname.startsWith("/docs/blocks")));

function Brand() {
  return (
    <Link href="/" className="k-wiggle -ml-1 inline-flex items-center gap-2 rounded-lg px-1 py-1 focus-ring" aria-label="Kairos home">
      <KMark className="size-8" />
      <span className="font-display text-[1.45rem] font-bold tracking-[-0.045em]">kairos</span>
    </Link>
  );
}

function SiteMenu({ pathname }: { pathname: string }) {
  return (
    <MobileNav closeKey={pathname}>
      <MobileNavTrigger className="h-9 min-w-9 border border-border px-0 hover:border-foreground hover:bg-transparent lg:hidden" />
      <MobileNavContent brand={<Brand />}>
        <MobileNavBody>
          {menuLinks.map((l) => (
            <MobileNavLink key={l.href} asChild active={isCurrent(l, pathname)}>
              <Link href={l.href}>{l.label}</Link>
            </MobileNavLink>
          ))}
          <MobileNavLink href={REPO}>GitHub</MobileNavLink>
          <MobileNavSection title="Display">
            <div className="pt-2 pb-4">
              <DisplaySettings compact />
            </div>
          </MobileNavSection>
        </MobileNavBody>
      </MobileNavContent>
    </MobileNav>
  );
}

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  return (
    <header
      className={
        "sticky top-0 z-header flex h-16 items-center gap-4 sm:gap-6 " +
        // Full-bleed background and rule behind a header that lives inside a centred container.
        "before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-[100vw] before:-translate-x-1/2 before:border-b before:border-border before:bg-background"
      }
    >
      <Brand />
      <nav aria-label="Main" className="max-lg:hidden">
        <ul className="flex items-center gap-1 text-body-sm font-medium">
          {links.map((l) => {
            const current = isCurrent(l, pathname);
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={current ? "page" : undefined}
                  className="rounded-full px-3 py-1.5 transition-colors motion-hover focus-ring hover:bg-accent aria-[current=page]:bg-foreground aria-[current=page]:text-background"
                >
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <Search />
        <a href={REPO} className="rounded-full px-3 py-1.5 text-body-sm font-medium transition-colors motion-hover focus-ring hover:bg-accent max-lg:hidden">
          GitHub
        </a>
        <div className="flex items-center gap-2 max-lg:hidden">
          <DisplayMenu />
          <ThemeToggle />
        </div>
        <SiteMenu pathname={pathname} />
      </div>
    </header>
  );
}
