"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ChevronDownIcon, DotIcon, GlobeIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx";

export interface LanguageOption {
  /** BCP 47 tag: "en", "es", "pt-BR". */
  code: string;
  /** The language's name in itself: "Español", "Deutsch". People look for their own language, not its English name. */
  label: string;
  /** Name in the current UI language, shown as a hint: "Spanish". */
  hint?: string;
  /** URL of this page in that language. Makes each option a real link with hreflang. */
  href?: string;
  /**
   * Optional decorative mark before the name, e.g. <FlagIcon code="ES-CT" /> for Catalan.
   * A flag is a place, not a language: the name is always shown, and many
   * languages have no single flag (English, Spanish, Arabic). Leave it out
   * when no flag fits.
   */
  flag?: React.ReactNode;
}

export interface LanguageSwitcherProps {
  languages: readonly LanguageOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (code: string) => void;
  /** menu: a compact dropdown for headers. list: every language as an inline link, for footers and mobile menus. */
  variant?: "menu" | "list";
  /** What the menu trigger shows: the code (EN) or the name (English). Default code. */
  display?: "code" | "name";
  /** Accessible label for the control. Default "Language". */
  label?: string;
  triggerVariant?: React.ComponentProps<typeof Button>["variant"];
  align?: "start" | "center" | "end";
  className?: string;
}

const flagSlot = "inline-flex shrink-0 items-center [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4";

function LanguageFlag({ flag }: { flag: React.ReactNode }) {
  return (
    <span data-slot="language-switcher-flag" aria-hidden="true" className={flagSlot}>
      {flag}
    </span>
  );
}

/**
 * Choose the language of the site. Each option is written in its own
 * language and marked with lang, so screen readers pronounce it correctly.
 */
export function LanguageSwitcher({
  languages,
  value: valueProp,
  defaultValue,
  onValueChange,
  variant = "menu",
  display = "code",
  label = "Language",
  triggerVariant = "ghost",
  align = "end",
  className,
}: LanguageSwitcherProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue ?? languages[0]?.code ?? "");
  const value = valueProp ?? uncontrolled;
  const setValue = (code: string) => {
    if (valueProp === undefined) setUncontrolled(code);
    onValueChange?.(code);
  };
  const current = languages.find((l) => l.code === value) ?? languages[0];

  if (variant === "list") {
    return (
      <nav data-slot="language-switcher" data-variant="list" aria-label={label} className={cn("text-body-sm", className)}>
        <ul className="flex flex-wrap items-center gap-x-1 gap-y-1">
          {languages.map((language) => {
            const selected = language.code === value;
            const common = cn(
              "pressable focus-ring inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-muted-foreground hover:bg-accent hover:text-foreground",
              "aria-[current=true]:bg-highlight aria-[current=true]:font-semibold aria-[current=true]:text-highlight-foreground",
            );
            return (
              <li key={language.code}>
                {language.href ? (
                  <a
                    href={language.href}
                    hrefLang={language.code}
                    lang={language.code}
                    aria-current={selected ? "true" : undefined}
                    onClick={() => setValue(language.code)}
                    className={common}
                  >
                    {language.flag ? <LanguageFlag flag={language.flag} /> : null}
                    {language.label}
                  </a>
                ) : (
                  <button
                    type="button"
                    lang={language.code}
                    aria-current={selected ? "true" : undefined}
                    onClick={() => setValue(language.code)}
                    className={common}
                  >
                    {language.flag ? <LanguageFlag flag={language.flag} /> : null}
                    {language.label}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          data-slot="language-switcher"
          data-variant="menu"
          variant={triggerVariant}
          size="sm"
          aria-label={
            // The name starts with the visible text (WCAG 2.5.3): "English, Language" or "EN, Language: English".
            current ? (display === "code" ? `${current.code.split("-")[0]?.toUpperCase()}, ${label}: ${current.label}` : `${current.label}, ${label}`) : label
          }
          className={cn("gap-1.5", className)}
        >
          {current?.flag ? <LanguageFlag flag={current.flag} /> : <GlobeIcon />}
          <span lang={current?.code} className={display === "code" ? "font-semibold" : undefined}>
            {display === "code" ? current?.code.split("-")[0]?.toUpperCase() : current?.label}
          </span>
          <ChevronDownIcon className="size-3 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="min-w-48">
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={setValue}>
          {languages.map((language) => {
            const content = (
              <>
                {language.flag ? <LanguageFlag flag={language.flag} /> : null}
                <span lang={language.code}>{language.label}</span>
                {language.hint ? <span className="ms-auto ps-4 text-caption text-muted-foreground">{language.hint}</span> : null}
              </>
            );
            if (language.href) {
              // A real link (crawlable, opens in a new tab) with its own indicator: radio items cannot wrap an anchor.
              const selected = language.code === value;
              return (
                <DropdownMenuItem key={language.code} asChild className="ps-8">
                  <a href={language.href} hrefLang={language.code} aria-current={selected ? "true" : undefined} onClick={() => setValue(language.code)}>
                    <span className="absolute start-2 flex size-4 items-center justify-center">{selected ? <DotIcon /> : null}</span>
                    {content}
                  </a>
                </DropdownMenuItem>
              );
            }
            return (
              <DropdownMenuRadioItem key={language.code} value={language.code}>
                {content}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
