// Audit 21 · Status 0.4.17: unsafe URLs (MEDIA 1), invalid dates and uptime (MEDIA 2), IncidentComposer rejections (MEDIA 3).
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it } from "vitest";
import {
  IncidentCard,
  IncidentComposer,
  MaintenanceNotice,
  StatusBadge,
  StatusOverall,
  StatusRegionSwitcher,
  StatusTime,
  SystemStatusBanner,
  UptimeBar,
  type Incident,
  type Maintenance,
} from "../src/index.ts";

const T = Date.UTC(2026, 11, 14, 10);
const incident = (over: Partial<Incident> = {}): Incident => ({
  id: "i1",
  title: "API errors",
  impact: "major",
  status: "investigating",
  affected: [{ componentId: "api", status: "major_outage" }],
  updates: [{ status: "investigating", body: "Looking into it.", at: T }],
  startedAt: T,
  ...over,
});
const maintenance = (over: Partial<Maintenance> = {}): Maintenance => ({
  id: "m1",
  title: "Database upgrade",
  scheduledFor: T + 3_600_000,
  scheduledUntil: T + 7_200_000,
  status: "scheduled",
  affected: [],
  ...over,
});

const unsafe = ["javascript:alert(1)", "data:text/html,<script>alert(1)</script>", "vbscript:x"];

describe("MEDIA 1: status links drop unsafe URLs", () => {
  it.each(unsafe)("IncidentCard, StatusOverall, SystemStatusBanner, StatusBadge and MaintenanceNotice drop %s", (url) => {
    const { container } = render(
      <div>
        <IncidentCard incident={incident({ href: url })} now={T} />
        <StatusOverall incidents={[incident({ href: url })]} />
        <SystemStatusBanner status="major_outage" href={url} now={T} />
        <StatusBadge status="operational" href={url} />
        <MaintenanceNotice maintenance={maintenance({ href: url })} now={T} calendar={false} />
      </div>,
    );
    for (const a of container.querySelectorAll("a")) expect(a.getAttribute("href") ?? "").not.toMatch(/^(javascript|data:text|vbscript)/i);
    expect(container.querySelectorAll("a[href]")).toHaveLength(0);
  });

  it("MaintenanceNotice leaves an unsafe href out of the calendar file", () => {
    const { container } = render(<MaintenanceNotice maintenance={maintenance({ href: "javascript:alert(1)" })} now={T} />);
    const ics = container.querySelector<HTMLAnchorElement>("[data-slot=maintenance-notice-calendar]")!.getAttribute("href")!;
    expect(ics.startsWith("data:text/calendar")).toBe(true);
    expect(decodeURIComponent(ics)).not.toMatch(/javascript/i);
  });

  it("StatusRegionSwitcher turns a region with an unsafe href into a button", () => {
    render(
      <StatusRegionSwitcher
        variant="tabs"
        regions={[
          { id: "eu", label: "Europe", status: "operational", href: "data:text/html,x" },
          { id: "us", label: "Americas", status: "operational", href: "/us" },
        ]}
      />,
    );
    expect(screen.getByText("Europe").closest("a")).toBeNull();
    expect(screen.getByText("Europe").closest("button")).not.toBeNull();
    expect(screen.getByText("Americas").closest("a")).toHaveAttribute("href", "/us");
  });

  it("UptimeBar's day card drops an unsafe incident href", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <UptimeBar
        name="API"
        range={1}
        end={new Date(2026, 11, 14)}
        days={[{ date: "2026-12-14", uptimeRatio: 0.9, worstStatus: "major_outage", incidentIds: ["i1"] }]}
        incidents={[{ id: "i1", title: "API errors", href: "javascript:alert(1)" }]}
      />,
    );
    await user.click(container.querySelector<HTMLElement>("[data-slot=uptime-bar-day]")!);
    expect(await screen.findByText("API errors")).toBeInTheDocument();
    expect(screen.getByText("API errors").closest("a")).toBeNull();
  });
});

describe("MEDIA 2: invalid dates never throw; uptime is never NaN or over 100%", () => {
  it("IncidentCard with invalid startedAt and update times renders", () => {
    const { container } = render(
      <IncidentCard incident={incident({ status: "resolved", startedAt: "nope", resolvedAt: "nope", updates: [{ status: "resolved", body: "Fixed.", at: "nope" }] })} />,
    );
    expect(screen.getByText("API errors")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/NaN/);
  });

  it("StatusTime with an invalid date renders nothing", () => {
    const { container } = render(<StatusTime date="nope" />);
    expect(container.querySelector("time")).toBeNull();
  });

  it("StatusOverall with an invalid updatedAt renders without the updated line", () => {
    const { container } = render(<StatusOverall status="operational" updatedAt="nope" />);
    expect(container.querySelector("[data-slot=status-overall-updated]")).toBeNull();
  });

  it("UptimeBar never claims NaN% or more than 100%", () => {
    const { container, rerender } = render(<UptimeBar name="API" range={1} end={new Date(2026, 11, 14)} days={[{ date: "2026-12-14", uptimeRatio: Number.NaN, worstStatus: "operational" }]} />);
    expect(container.textContent).not.toMatch(/NaN/);
    rerender(<UptimeBar name="API" range={1} end={new Date(2026, 11, 14)} days={[{ date: "2026-12-14", uptimeRatio: 1.5, worstStatus: "operational" }]} />);
    expect(container.textContent).not.toMatch(/150/);
    expect(container.textContent).toMatch(/100\.00%/);
  });

  it("MaintenanceNotice treats an inverted window as no window", () => {
    const { container } = render(<MaintenanceNotice maintenance={maintenance({ scheduledFor: T + 7_200_000, scheduledUntil: T + 3_600_000 })} now={T} />);
    expect(container.querySelector("[data-slot=maintenance-notice-window]")).toBeNull();
    expect(container.querySelector("[data-slot=maintenance-notice-calendar]")).toBeNull();
    expect(screen.getByText("Database upgrade")).toBeInTheDocument();
  });

  it("MaintenanceNotice with an unparseable window renders", () => {
    const { container } = render(<MaintenanceNotice maintenance={maintenance({ scheduledFor: "nope", scheduledUntil: "nope" })} now={T} />);
    expect(container.querySelector("[data-slot=maintenance-notice-window]")).toBeNull();
  });
});

describe("MEDIA 3: IncidentComposer shows a rejected onSubmit and keeps the draft", () => {
  it("announces the failure and keeps the title", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <IncidentComposer
        components={[{ id: "api", name: "API", status: "operational" }]}
        onSubmit={() => Promise.reject(new Error("500"))}
      />,
    );
    const title = await screen.findByLabelText("Title");
    await user.type(title, "API errors");
    await user.type(container.querySelector<HTMLElement>('[data-field="message"] textarea')!, "Looking into it.");
    await user.click(screen.getByRole("button", { name: /^(Publish|Create)/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not publish");
    expect(screen.getByLabelText("Title")).toHaveValue("API errors");
  });
});
