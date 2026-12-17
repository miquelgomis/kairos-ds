import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "AddToCalendar",
  slug: "add-to-calendar",
  kind: "core",
  group: "Actions",
  summary: "An \"Add to calendar\" menu with Google, Apple (.ics), Outlook and Yahoo, plus helpers that build the .ics file and the provider links, with times in UTC so every calendar shows the right local time.",
  use: ["Event pages, bookings, webinars, appointment confirmations"],
  avoid: ["Recurring schedules: generate a calendar feed on the server"],
  parts: [
    { name: "AddToCalendar", slot: "add-to-calendar", description: "The trigger button." },
    { name: "menu", slot: "add-to-calendar-menu", description: "The provider menu; items carry data-provider." },
  ],
  variants: [
    { name: "variant", values: ["primary", "secondary", "outline", "ghost"], default: "outline" },
  ],
  props: [
    { name: "event", type: "{ title, start, end?, allDay?, description?, location?, url?, uid?, organizer? }", description: "End defaults to an hour after start." },
    { name: "providers", type: "(\"google\" | \"apple\" | \"outlook\" | \"office365\" | \"yahoo\" | \"ics\")[]", default: "google, apple, outlook, office365, yahoo", description: "" },
    { name: "label", type: "string", default: "\"Add to calendar\"", description: "" },
    { name: "icons", type: "Partial<Record<provider, ReactNode>>", description: "Your brand marks." },
    { name: "buildIcs / downloadIcs / googleCalendarUrl / outlookCalendarUrl / yahooCalendarUrl", type: "function", description: "Use them in your own UI or emails. They throw a RangeError for an invalid date; check with calendarEventError(event) first." },
  ],
  states: ["data-state"],
  tokens: ["popover", "accent", "input"],
  motion: ["enter-popover"],
  accessibility: {
    role: "button + menu",
    keyboard: [
      { keys: "Enter / Space / ArrowDown", action: "Opens the menu" },
      { keys: "Arrow keys", action: "Move between calendars" },
      { keys: "Enter", action: "Opens the calendar or downloads the file" },
    ],
    notes: ["Web calendars open in a new tab (marked with an external-link icon); Apple downloads the .ics.", "The .ics follows RFC 5545: CRLF, escaped text, 75-octet folding, UTC times, all-day dates.", "An event with an invalid start or end (or an end before the start) renders the button disabled, with no menu, and warns in development. buildIcs and the URL helpers throw a RangeError for it; calendarEventError(event) checks first without throwing."],
  },
  registryDependencies: ["button", "dropdown-menu", "icons"],
  dependencies: [],
  example: "<AddToCalendar event={{ title: \"Kairos launch\", start: \"2027-01-20T17:00:00Z\", end: \"2027-01-20T18:00:00Z\", location: \"Online\", url: \"https://kairos.miquelgomis.es\" }} />",
});
