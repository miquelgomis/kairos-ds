"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { CalendarIcon, ChevronDownIcon, DownloadIcon, ExternalLinkIcon } from "../lib/icons.tsx";
import { Button, type ButtonProps } from "./button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu.tsx";

export interface CalendarEvent {
  title: string;
  start: Date | string | number;
  /** Default: start + 1 hour (or the same day when allDay). */
  end?: Date | string | number;
  /** Whole days: start and end are dates; end is inclusive. */
  allDay?: boolean;
  description?: string;
  location?: string;
  /** A link back to the event page. */
  url?: string;
  /** Stable id so re-adding updates instead of duplicating. */
  uid?: string;
  /** Organizer, "Name <email>" or an email. */
  organizer?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
const toDate = (v: Date | string | number) => (v instanceof Date ? v : new Date(v));
const warned = new Set<string>();
const isUsable = (d: Date) => !Number.isNaN(d.getTime());

/** Why an event can't be written to a calendar (an unparsable start or end, an end before the start), or null when it can. */
export function calendarEventError(event: CalendarEvent): string | null {
  const start = toDate(event.start);
  if (!isUsable(start)) return `start is not a valid date (${String(event.start)})`;
  if (event.end === undefined) return null;
  const end = toDate(event.end);
  if (!isUsable(end)) return `end is not a valid date (${String(event.end)})`;
  if (end.getTime() < start.getTime()) return "end is before start";
  return null;
}

/**
 * The event's start and end. Throws a RangeError on an invalid date, so the
 * helpers below never write NaN into a file or a link.
 */
function range(event: CalendarEvent): { start: Date; end: Date } {
  const error = calendarEventError(event);
  if (error) throw new RangeError(`[kairos] Add to calendar: ${error}.`);
  const start = toDate(event.start);
  const end = event.end !== undefined ? toDate(event.end) : new Date(start.getTime() + (event.allDay ? 0 : 3_600_000));
  return { start, end };
}

/** 20261214T093000Z: UTC, so every calendar shows the right local time. */
function utcStamp(d: Date): string {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** 20261214: the calendar date as the person wrote it (local fields). */
function dateStamp(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

function nextDay(d: Date): Date {
  const n = new Date(d);
  n.setDate(n.getDate() + 1);
  return n;
}

function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
}

/** A value that can't be escaped (UID, URL, an address): control characters removed, so a line break can't start a new property. */
const oneLine = (text: string) => text.replace(/[\u0000-\u001f\u007f]+/g, "").trim();

/** Fold lines at 75 octets, as RFC 5545 asks. */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let current = "";
  let size = 0;
  for (const ch of line) {
    const len = new TextEncoder().encode(ch).length;
    if (size + len > (out.length ? 74 : 75)) {
      out.push(current);
      current = "";
      size = 0;
    }
    current += ch;
    size += len;
  }
  out.push(current);
  return out.join("\r\n ");
}

/** An iCalendar (.ics) file for Apple Calendar, Outlook desktop and anything else that imports one. */
export function buildIcs(event: CalendarEvent, now: Date = new Date()): string {
  const { start, end } = range(event);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kairos//Add to calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${oneLine(event.uid ?? `${utcStamp(start)}-${Math.abs(hash(event.title))}@kairos`)}`,
    `DTSTAMP:${utcStamp(now)}`,
    ...(event.allDay
      ? [`DTSTART;VALUE=DATE:${dateStamp(start)}`, `DTEND;VALUE=DATE:${dateStamp(nextDay(end))}`]
      : [`DTSTART:${utcStamp(start)}`, `DTEND:${utcStamp(end)}`]),
    `SUMMARY:${escapeIcs(event.title)}`,
    ...(event.description ? [`DESCRIPTION:${escapeIcs(event.description + (event.url ? `\n\n${event.url}` : ""))}`] : event.url ? [`DESCRIPTION:${escapeIcs(event.url)}`] : []),
    ...(event.location ? [`LOCATION:${escapeIcs(event.location)}`] : []),
    ...(event.url && oneLine(event.url) ? [`URL:${oneLine(event.url)}`] : []),
    ...(event.organizer ? [`ORGANIZER${organizer(event.organizer)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

function organizer(value: string): string {
  const m = oneLine(value).match(/^(.*)<(.+)>$/);
  // CN is a parameter: quoted, and a quote can't appear inside it.
  return m ? `;CN="${oneLine(m[1]!).replace(/"/g, "")}":mailto:${oneLine(m[2]!)}` : `:mailto:${oneLine(value)}`;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

function details(event: CalendarEvent): string {
  return [event.description, event.url].filter(Boolean).join("\n\n");
}

export function googleCalendarUrl(event: CalendarEvent): string {
  const { start, end } = range(event);
  const dates = event.allDay ? `${dateStamp(start)}/${dateStamp(nextDay(end))}` : `${utcStamp(start)}/${utcStamp(end)}`;
  const p = new URLSearchParams({ action: "TEMPLATE", text: event.title, dates });
  const d = details(event);
  if (d) p.set("details", d);
  if (event.location) p.set("location", event.location);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/** Outlook on the web: "live" for personal (outlook.com), "office" for work and school (Microsoft 365). */
export function outlookCalendarUrl(event: CalendarEvent, kind: "live" | "office" = "live"): string {
  const { start, end } = range(event);
  const p = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: event.title,
    startdt: event.allDay ? isoDate(start) : start.toISOString(),
    enddt: event.allDay ? isoDate(nextDay(end)) : end.toISOString(),
  });
  if (event.allDay) p.set("allday", "true");
  const d = details(event);
  if (d) p.set("body", d);
  if (event.location) p.set("location", event.location);
  const host = kind === "office" ? "outlook.office.com" : "outlook.live.com";
  return `https://${host}/calendar/0/action/compose?${p.toString()}`;
}

export function yahooCalendarUrl(event: CalendarEvent): string {
  const { start, end } = range(event);
  const p = new URLSearchParams({ v: "60", title: event.title });
  if (event.allDay) {
    p.set("st", dateStamp(start));
    p.set("et", dateStamp(nextDay(end)));
    p.set("dur", "allday");
  } else {
    p.set("st", utcStamp(start));
    p.set("et", utcStamp(end));
  }
  const d = details(event);
  if (d) p.set("desc", d);
  if (event.location) p.set("in_loc", event.location);
  return `https://calendar.yahoo.com/?${p.toString()}`;
}

/** Save the .ics file. */
export function downloadIcs(event: CalendarEvent, filename?: string): void {
  const blob = new Blob([buildIcs(event)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename ?? `${event.title.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "event"}.ics`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type CalendarProvider = "google" | "apple" | "outlook" | "office365" | "yahoo" | "ics";

const providerLabel: Record<CalendarProvider, string> = {
  google: "Google Calendar",
  apple: "Apple Calendar",
  outlook: "Outlook.com",
  office365: "Outlook (work or school)",
  yahoo: "Yahoo Calendar",
  ics: "Download .ics file",
};

export interface AddToCalendarProps extends Omit<ButtonProps, "children"> {
  event: CalendarEvent;
  /** Which options to offer, in order. Default google, apple, outlook, office365, yahoo. */
  providers?: readonly CalendarProvider[];
  /** Button text. Default "Add to calendar". */
  label?: string;
  /** Icons per provider (brand marks from your own set). */
  icons?: Partial<Record<CalendarProvider, React.ReactNode>>;
}

/**
 * "Add to calendar": a menu with Google, Apple (.ics), Outlook and Yahoo.
 * Times are written in UTC so every calendar shows them in the reader's zone.
 */
export function AddToCalendar({ event, providers = ["google", "apple", "outlook", "office365", "yahoo"], label = "Add to calendar", icons = {}, variant = "outline", className, ...props }: AddToCalendarProps) {
  const error = calendarEventError(event);
  if (error) {
    // Never offer a corrupt file: the button stays, disabled and without a menu, and development says why.
    const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
    const message = `[kairos] AddToCalendar: ${error}. The button is disabled until the event has valid dates.`;
    if (env !== undefined && env !== "production" && !warned.has(message)) {
      warned.add(message);
      console.warn(message);
    }
    return (
      <Button data-slot="add-to-calendar" data-invalid="" variant={variant} startIcon={<CalendarIcon />} className={cn(className)} {...props} disabled>
        {label}
      </Button>
    );
  }
  const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
  const select = (p: CalendarProvider) => {
    switch (p) {
      case "google":
        return open(googleCalendarUrl(event));
      case "outlook":
        return open(outlookCalendarUrl(event, "live"));
      case "office365":
        return open(outlookCalendarUrl(event, "office"));
      case "yahoo":
        return open(yahooCalendarUrl(event));
      default:
        return downloadIcs(event);
    }
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button data-slot="add-to-calendar" variant={variant} startIcon={<CalendarIcon />} endIcon={<ChevronDownIcon />} className={cn(className)} {...props}>
          {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" data-slot="add-to-calendar-menu">
        {providers.map((p) => (
          <DropdownMenuItem
            key={p}
            data-provider={p}
            startIcon={icons[p] ?? (p === "apple" || p === "ics" ? <DownloadIcon /> : <CalendarIcon />)}
            endIcon={p === "apple" || p === "ics" ? undefined : <ExternalLinkIcon className="size-3.5" />}
            onSelect={() => select(p)}
          >
            {providerLabel[p]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
