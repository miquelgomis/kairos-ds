"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ChevronsUpDownIcon, GlobeIcon, LogOutIcon, MonitorIcon, MoonIcon, SunIcon } from "../lib/icons.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx";
import { useTheme, type ThemePreference } from "./theme-toggle.tsx";

export interface MenuUser {
  name: string;
  email?: string;
  avatarSrc?: string;
}

export interface UserMenuLanguage {
  value: string;
  options: readonly { value: string; label: string }[];
  onValueChange: (value: string) => void;
}

export interface UserMenuProps {
  user: MenuUser;
  /** Your items between the header and the theme group: Profile, Settings, Billing. Use DropdownMenuItem. */
  children?: React.ReactNode;
  /** Show the theme submenu. Default true. Uses Kairos's theme store unless you pass theme + onThemeChange. */
  showTheme?: boolean;
  theme?: ThemePreference;
  onThemeChange?: (theme: ThemePreference) => void;
  language?: UserMenuLanguage;
  onSignOut?: () => void;
  /** "avatar": just the picture (top bars). "full": avatar, name and email (sidebars). */
  trigger?: "avatar" | "full";
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
  className?: string;
  /** Every string, for translation. Defaults in defaultUserMenuLabels. */
  labels?: Partial<Omit<UserMenuLabels, "themes">> & { themes?: Partial<UserMenuLabels["themes"]> };
}

export interface UserMenuLabels {
  /** Name of the avatar trigger. */
  trigger: (name: string) => string;
  theme: string;
  themes: Record<ThemePreference, string>;
  language: string;
  signOut: string;
}

export const defaultUserMenuLabels: UserMenuLabels = {
  trigger: (name) => `Account menu for ${name}`,
  theme: "Theme",
  themes: { light: "Light", dark: "Dark", system: "System" },
  language: "Language",
  signOut: "Sign out",
};

/**
 * The account menu on the avatar: who is signed in, your links, theme and
 * language, and sign out at the end.
 */
export function UserMenu({
  user,
  children,
  showTheme = true,
  theme: themeProp,
  onThemeChange,
  language,
  onSignOut,
  trigger = "avatar",
  align = "end",
  side,
  className,
  labels: labelsProp,
}: UserMenuProps) {
  const l = { ...defaultUserMenuLabels, ...labelsProp, themes: { ...defaultUserMenuLabels.themes, ...labelsProp?.themes } };
  const [storedTheme, setStoredTheme] = useTheme();
  const theme = themeProp ?? storedTheme;
  const setTheme = onThemeChange ?? setStoredTheme;
  const avatar = (size: "md" | "lg", decorative = false) => (
    <Avatar size={size}>
      {user.avatarSrc ? <AvatarImage src={user.avatarSrc} alt="" /> : null}
      <AvatarFallback>
        {decorative ? (
          // The avatar trigger is named by aria-label: draw the initials with CSS content so they
          // are not visible text that the name would have to repeat (WCAG 2.5.3).
          <span aria-hidden="true" data-initials={initialsOf(user.name)} className="before:content-[attr(data-initials)]" />
        ) : (
          initialsOf(user.name)
        )}
      </AvatarFallback>
    </Avatar>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {trigger === "avatar" ? (
          <button
            type="button"
            data-slot="user-menu-trigger"
            aria-label={l.trigger(user.name)}
            className={cn("grid size-10 place-items-center rounded-full pressable focus-ring hover:bg-accent", className)}
          >
            {avatar("md", true)}
          </button>
        ) : (
          <button
            type="button"
            data-slot="user-menu-trigger"
            className={cn(
              "flex w-full min-w-0 items-center gap-3 rounded-xl p-2 text-left pressable focus-ring hover:bg-accent hover:text-accent-foreground data-[state=open]:bg-accent",
              className,
            )}
          >
            {avatar("md")}
            <span className="grid min-w-0 flex-1">
              <span className="truncate text-label">{user.name}</span>
              {user.email ? <span className="truncate text-caption text-muted-foreground">{user.email}</span> : null}
            </span>
            <ChevronsUpDownIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent data-slot="user-menu" align={align} side={side} className="w-64">
        <DropdownMenuLabel className="flex items-center gap-3 px-2.5 py-2 font-normal">
          {avatar("lg")}
          <span className="grid min-w-0">
            <span className="truncate text-label text-foreground">{user.name}</span>
            {user.email ? <span className="truncate text-caption text-muted-foreground">{user.email}</span> : null}
          </span>
        </DropdownMenuLabel>
        {children ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>{children}</DropdownMenuGroup>
          </>
        ) : null}
        {showTheme || language ? <DropdownMenuSeparator /> : null}
        {showTheme ? (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              {theme === "dark" ? <MoonIcon /> : theme === "light" ? <SunIcon /> : <MonitorIcon />}
              {l.theme}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as ThemePreference)}>
                <DropdownMenuRadioItem value="light">{l.themes.light}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark">{l.themes.dark}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="system">{l.themes.system}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ) : null}
        {language ? (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <GlobeIcon />
              {l.language}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuRadioGroup value={language.value} onValueChange={language.onValueChange}>
                {language.options.map((o) => (
                  <DropdownMenuRadioItem key={o.value} value={o.value}>
                    {o.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ) : null}
        {onSignOut ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onSignOut}>
              <LogOutIcon className="rtl:-scale-x-100" />
              {l.signOut}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
