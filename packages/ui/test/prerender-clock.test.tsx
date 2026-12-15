import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AvailabilityCalendar } from "../src/components/availability-calendar.tsx";
import { Calendar } from "../src/components/calendar.tsx";
import { DatePicker } from "../src/components/date-picker.tsx";
import { MonthPicker } from "../src/components/month-picker.tsx";
import { YearPicker } from "../src/components/year-picker.tsx";
import { DataExportRequest } from "../src/components/data-export-request.tsx";
import { DomainVerification } from "../src/components/domain-verification.tsx";
import { Elapsed } from "../src/components/elapsed.tsx";
import { IncidentCard } from "../src/components/incident-card.tsx";
import { IncidentComposer } from "../src/components/incident-composer.tsx";
import { IncidentHistory } from "../src/components/incident-history.tsx";
import { MaintenanceNotice } from "../src/components/maintenance-notice.tsx";
import { MembersList } from "../src/components/members-list.tsx";
import { PasskeyManager } from "../src/components/passkey-manager.tsx";
import { RichTextEditor } from "../src/components/rich-text-editor.tsx";
import { SessionList } from "../src/components/session-list.tsx";
import { StatusOverall } from "../src/components/status-overall.tsx";
import { SystemStatusBanner } from "../src/components/system-status-banner.tsx";
import { VerificationBadge } from "../src/components/verification-badge.tsx";
import { VoiceInput } from "../src/components/voice-input.tsx";
import { WebPreview } from "../src/components/web-preview.tsx";
import type { Incident, Maintenance } from "../src/lib/status-page.ts";

/** Server-render `node` and count the clock and randomness reads it makes. */
function unstableReads(node: React.ReactNode) {
  const now = vi.spyOn(Date, "now");
  const random = vi.spyOn(Math, "random");
  const RealDate = Date;
  let bare = 0;
  globalThis.Date = class extends RealDate {
    constructor(...args: ConstructorParameters<DateConstructor> | []) {
      if (args.length === 0) bare++;
      super(...(args as ConstructorParameters<DateConstructor>));
    }
  } as DateConstructor;
  let html: string;
  try {
    html = renderToString(<>{node}</>);
  } finally {
    globalThis.Date = RealDate;
  }
  const counts = { dateNow: now.mock.calls.length, newDate: bare, random: random.mock.calls.length };
  now.mockRestore();
  random.mockRestore();
  return { html, ...counts };
}

const T = Date.UTC(2026, 10, 20, 12);
const HOUR = 3_600_000;
const incident: Incident = {
  id: "i1",
  title: "Slow API responses",
  impact: "minor",
  status: "investigating",
  affected: [{ componentId: "api", status: "degraded" }],
  updates: [{ status: "investigating", at: T, body: "Looking into it." }],
  startedAt: T,
};
const maintenance: Maintenance = {
  id: "m1",
  title: "Database upgrade",
  scheduledFor: T + 2 * HOUR,
  scheduledUntil: T + 3 * HOUR,
  status: "scheduled",
  affected: [{ componentId: "api", status: "maintenance" }],
};

// Next.js with cacheComponents refuses to prerender a Client Component that reads the clock.
describe("server render reads no clock", () => {
  afterEach(() => vi.useRealTimers());

  it("draws a placeholder grid, and the real one when given today", () => {
    expect(renderToString(<Calendar mode="single" />)).toContain("data-pending");
    const html = renderToString(<Calendar mode="single" today={new Date(2026, 0, 15)} month={new Date(2026, 0, 1)} />);
    expect(html).not.toContain("data-pending");
    expect(html).toContain("2026");
  });

  it("never calls Date.now or new Date() while rendering on the server", () => {
    const now = vi.spyOn(Date, "now");
    const RealDate = Date;
    let bare = 0;
    globalThis.Date = class extends RealDate {
      constructor(...args: ConstructorParameters<DateConstructor> | []) {
        if (args.length === 0) bare++;
        super(...(args as ConstructorParameters<DateConstructor>));
      }
    } as DateConstructor;
    try {
      renderToString(
        <>
          <Calendar mode="single" />
          <AvailabilityCalendar getDay={() => ({ price: 100 })} minNights={2} currency="EUR" />
          <DatePicker />
          <MonthPicker />
          <YearPicker />
        </>,
      );
    } finally {
      globalThis.Date = RealDate;
    }
    expect(bare).toBe(0);
    expect(now).not.toHaveBeenCalled();
  });

  // The components the prerender catalog check (scripts/check-prerender.ts) found reading the clock
  // or Math.random() while rendering on the server.
  it("relative times, elapsed times and status models wait for hydration", () => {
    const reads = unstableReads(
      <>
        <SessionList sessions={[{ id: "1", device: "iPhone", lastActiveAt: new Date(T) }]} onRevoke={() => {}} />
        <PasskeyManager passkeys={[{ id: "1", name: "iCloud Keychain", createdAt: new Date(T), lastUsedAt: new Date(T) }]} onAdd={() => {}} onRename={() => {}} onRemove={() => {}} />
        <MembersList members={[{ id: "1", email: "ana@example.com", role: "admin", lastActiveAt: new Date(T) }, { id: "2", email: "leo@example.com", role: "member", status: "invited", invitedAt: new Date(T) }]} roles={[{ value: "admin", label: "Admin" }, { value: "member", label: "Member" }]} />
        <DataExportRequest current={{ id: "1", status: "preparing", requestedAt: new Date(T) }} />
        <DomainVerification domain="example.com" token="k7f2" status="failed" lastCheckedAt={new Date(T)} />
        <StatusOverall components={[{ id: "api", name: "API", status: "operational" }]} maintenances={[maintenance]} updatedAt={T} />
        <SystemStatusBanner incidents={[incident]} maintenances={[maintenance]} href="#status" />
        <IncidentCard incident={incident} />
        <MaintenanceNotice maintenance={maintenance} />
        <IncidentHistory incidents={[incident]} />
        <IncidentHistory incidents={[incident]} mode="days" />
        <IncidentComposer components={[{ id: "api", name: "API", status: "degraded" }]} />
        <Elapsed since={T} />
        <VerificationBadge kind="identity" verifiedAt={new Date(T)} expiresAt={new Date(T + HOUR)} />
        <VoiceInput status="recording" onStart={() => {}} onStop={() => {}} />
        <WebPreview src="https://shop.example.com" title="Preview" />
      </>,
    );
    expect(reads).toMatchObject({ dateNow: 0, newDate: 0, random: 0 });
    // Placeholders until hydration: the absolute date, then the relative one.
    expect(reads.html).toContain("Nov 20, 2026, 12:00 PM</time>");
  });

  it("the rich text editor renders an empty frame without running Tiptap", () => {
    const reads = unstableReads(<RichTextEditor label="Post body" defaultValue="<p>Hello</p>" />);
    expect(reads).toMatchObject({ dateNow: 0, newDate: 0, random: 0 });
    expect(reads.html).toContain('data-slot="editor-surface"');
  });
});
