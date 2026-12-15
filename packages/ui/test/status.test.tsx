import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  IncidentCard,
  IncidentComposer,
  IncidentHistory,
  IncidentUpdates,
  MaintenanceNotice,
  StatusAdminComponents,
  StatusBadge,
  StatusComponentList,
  StatusLegend,
  StatusOverall,
  StatusPageProvider,
  StatusRegionSwitcher,
  StatusSubscribe,
  SystemStatusBanner,
  UptimeBar,
  UptimeCalendar,
  floorRatio,
  formatSpan,
  formatUptime,
  fromStatuspage,
  fromBetterStackStatus,
  fromIncidentIoStatus,
  fromInstatusStatus,
  maintenanceToIcs,
  overallStatus,
  statusPageLabelsEs,
  worstStatus,
  type DailyUptime,
  type Incident,
  type Maintenance,
  type StatusListItem,
} from "../src/index.ts";
import {
  StatusResponseTime,
} from "../src/charts.ts";
import { axeViolations } from "./axe.ts";

// input-otp probes for password managers with elementFromPoint, which jsdom lacks.
document.elementFromPoint ??= () => null;

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const NOW = new Date(2026, 11, 14, 12, 0).valueOf();

function days(count: number, troubled: Record<number, Partial<DailyUptime>> = {}): DailyUptime[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(2026, 11, 14 - (count - 1 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const ago = count - 1 - i;
    return { date: key, uptimeRatio: 1, worstStatus: "operational" as const, ...troubled[ago] };
  });
}

const items: StatusListItem[] = [
  {
    id: "platform",
    name: "Platform",
    components: [
      { id: "web", name: "Website", status: "operational", uptime: days(90) },
      { id: "api", name: "API", description: "Public REST API.", status: "degraded", uptime: days(90, { 0: { worstStatus: "degraded", uptimeRatio: 0.9, downtimeMinutes: 144, breakdown: { degraded: 144 }, incidentIds: ["inc-1"] } }) },
    ],
  },
  { id: "billing", name: "Billing", components: [{ id: "payments", name: "Payments", status: "operational", uptime: days(90) }] },
  { id: "status-api", name: "Status API", status: "operational" },
];

const openIncident: Incident = {
  id: "inc-1",
  title: "Slow API responses",
  impact: "minor",
  status: "monitoring",
  href: "/incidents/inc-1",
  affected: [{ componentId: "api", status: "degraded" }],
  startedAt: NOW - 3 * HOUR,
  updates: [
    { status: "investigating", at: NOW - 3 * HOUR, body: "Looking into **slow** responses." },
    { status: "monitoring", at: NOW - 30 * MIN, body: "A fix is live.", affected: [{ componentId: "api", status: "degraded" }] },
  ],
};

const resolvedIncident: Incident = {
  id: "inc-2",
  title: "Payments failing",
  impact: "critical",
  status: "resolved",
  affected: [{ componentId: "payments", status: "major_outage" }],
  startedAt: NOW - 2 * DAY,
  resolvedAt: NOW - 2 * DAY + 2 * HOUR + 14 * MIN,
  updates: [{ status: "resolved", at: NOW - 2 * DAY + 2 * HOUR + 14 * MIN, body: "Recovered." }],
};

const maintenance: Maintenance = {
  id: "mnt-1",
  title: "Database upgrade",
  body: "Read-only for up to 10 minutes.",
  scheduledFor: NOW + 2 * DAY,
  scheduledUntil: NOW + 2 * DAY + 2 * HOUR,
  status: "scheduled",
  affected: [{ componentId: "api", status: "maintenance" }],
};

describe("status-page model", () => {
  it("takes the worst state, with unknown only when nothing is known", () => {
    expect(worstStatus(["operational", "degraded", "maintenance"])).toBe("degraded");
    expect(worstStatus(["unknown", "operational"])).toBe("operational");
    expect(worstStatus(["unknown", "unknown"])).toBe("unknown");
    expect(worstStatus([])).toBe("operational");
  });

  it("ranks an open incident over component states and maintenance below breakage", () => {
    const calm: StatusListItem[] = [{ id: "a", name: "A", status: "operational" }];
    expect(overallStatus({ components: calm })).toBe("operational");
    expect(overallStatus({ components: calm, incidents: [{ ...openIncident, impact: "major" }] })).toBe("partial_outage");
    expect(overallStatus({ components: [{ id: "a", name: "A", status: "maintenance" }] })).toBe("maintenance");
    expect(overallStatus({ components: [{ id: "a", name: "A", status: "maintenance" }, { id: "b", name: "B", status: "degraded" }] })).toBe("degraded");
    expect(overallStatus({ components: calm, maintenances: [{ ...maintenance, status: "in_progress" }] })).toBe("maintenance");
    expect(overallStatus({ components: calm, incidents: [resolvedIncident] })).toBe("operational");
  });

  it("never rounds uptime up", () => {
    expect(floorRatio(0.99996, 2)).toBe(0.9999);
    expect(formatUptime(0.99996, "en", 2)).toBe("99.99%");
    expect(formatUptime(0.98155, "en", 3)).toBe("98.155%");
    expect(formatUptime(1, "en", 2)).toBe("100.00%");
    expect(formatUptime(0.98155, "es-ES", 3)).toMatch(/98,155\s?%/);
  });

  it("formats spans as people say them", () => {
    expect(formatSpan(2 * HOUR + 14 * MIN, "en")).toMatch(/2.*h.*14.*min/);
    expect(formatSpan(30 * MIN, "en")).toMatch(/30.*min/);
  });

  it("writes an RFC 5545 calendar file", () => {
    const ics = maintenanceToIcs(maintenance, { now: NOW, url: "https://status.example.com/m/1" });
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain(`DTSTART:${new Date(NOW + 2 * DAY).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`);
    expect(ics).toContain("SUMMARY:Database upgrade");
    expect(ics).toContain("UID:mnt-1@status.local");
    expect(ics.split("\r\n").every((l) => l.length <= 75)).toBe(true);
  });

  it("maps provider data", () => {
    expect(fromBetterStackStatus("downtime")).toBe("major_outage");
    expect(fromInstatusStatus("PARTIALOUTAGE")).toBe("partial_outage");
    expect(fromIncidentIoStatus("full_outage")).toBe("major_outage");
    const data = fromStatuspage({
      components: [
        { id: "g", name: "Platform", status: "operational", group: true },
        { id: "c1", name: "API", status: "degraded_performance", group_id: "g" },
        { id: "c2", name: "Email", status: "under_maintenance" },
      ],
      incidents: [
        {
          id: "i1",
          name: "Slow API",
          status: "identified",
          impact: "minor",
          created_at: "2026-12-14T10:00:00Z",
          components: [{ id: "c1", name: "API", status: "degraded_performance" }],
          incident_updates: [{ status: "identified", body: "Found it", created_at: "2026-12-14T10:30:00Z" }],
        },
      ],
    });
    expect(data.items).toHaveLength(2);
    expect(data.items[0]).toMatchObject({ id: "g", components: [{ id: "c1", status: "degraded" }] });
    expect(data.items[1]).toMatchObject({ id: "c2", status: "maintenance" });
    expect(data.incidents[0]).toMatchObject({ impact: "minor", status: "identified", affected: [{ componentId: "c1", status: "degraded" }] });
  });
});

describe("UptimeBar", () => {
  it("draws one bar per day with a spoken summary, and moves by keyboard", async () => {
    const user = userEvent.setup();
    const { container } = render(<UptimeBar days={items[0] && "components" in items[0] ? items[0].components[1]!.uptime! : []} name="API" incidents={[openIncident]} />);
    const bars = container.querySelectorAll("[data-slot=uptime-bar-day]");
    expect(bars).toHaveLength(90);
    expect(screen.getByRole("group", { name: "API uptime, last 90 days" })).toBeInTheDocument();
    expect(container.querySelector("[data-slot=uptime-bar-summary]")).toHaveTextContent(/uptime over 90 days, 1 day with incidents/);
    // one tab stop: today
    expect([...bars].filter((b) => b.getAttribute("tabindex") === "0")).toHaveLength(1);
    expect(bars[89]).toHaveAttribute("tabindex", "0");
    await user.tab();
    expect(bars[89]).toHaveFocus();
    expect(bars[89]).toHaveAccessibleName(/Degraded performance 2 hr, 24 min, 90.00% uptime/);
    const card = container.querySelector("[data-slot=uptime-bar-card]")!;
    expect(card).toHaveTextContent("Degraded performance");
    expect(within(card as HTMLElement).getByRole("link", { name: "Slow API responses" })).toHaveAttribute("href", "/incidents/inc-1");
    await user.keyboard("{ArrowLeft}");
    expect(bars[88]).toHaveFocus();
    expect(container.querySelector("[data-slot=uptime-bar-card]")).toHaveTextContent("No downtime recorded");
    await user.keyboard("{Home}");
    expect(bars[0]).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(container.querySelector("[data-slot=uptime-bar-card]")).toBeNull();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("marks days without data", () => {
    const { container } = render(<UptimeBar days={days(10)} range={30} />);
    expect(container.querySelectorAll("[data-status=unknown]")).toHaveLength(20);
  });
});

describe("StatusOverall", () => {
  it("leads with the worst state and links the open incident", async () => {
    const { container, rerender } = render(<StatusOverall components={items} incidents={[openIncident]} updatedAt={NOW} />);
    expect(screen.getByRole("heading", { name: "Degraded performance" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View incident/ })).toHaveAttribute("href", "/incidents/inc-1");
    expect(container.querySelector("[data-slot=status-overall]")).toHaveAttribute("data-status", "degraded");
    rerender(<StatusOverall status="operational" updatedAt={NOW} />);
    expect(screen.getByRole("heading", { name: "All systems operational" })).toBeInTheDocument();
    await waitFor(() => expect(document.querySelector("[data-kairos-announcer]")).toHaveTextContent("All systems operational"));
    expect(await axeViolations(container)).toEqual([]);
  });

  it("speaks Spanish through the provider", () => {
    render(
      <StatusPageProvider labels={statusPageLabelsEs}>
        <StatusOverall status="operational" />
      </StatusPageProvider>,
    );
    expect(screen.getByRole("heading", { name: "Todos los servicios están en línea" })).toBeInTheDocument();
  });
});

describe("StatusComponentList", () => {
  it("opens groups in trouble and keeps calm ones shut", async () => {
    const { container } = render(<StatusComponentList items={items} />);
    const groups = container.querySelectorAll("[data-slot=status-group]");
    expect(groups[0]).toHaveAttribute("data-state", "open");
    expect(groups[1]).toHaveAttribute("data-state", "closed");
    expect(screen.getByRole("button", { name: /Platform/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Status API")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "About API" }));
    expect(await screen.findByText("Public REST API.")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Incidents", () => {
  it("shows elapsed and resolved spans", () => {
    render(
      <>
        <IncidentCard incident={openIncident} now={NOW} components={[{ id: "api", name: "API" }]} />
        <IncidentCard incident={resolvedIncident} now={NOW} variant="compact" />
      </>,
    );
    expect(screen.getByText(/Ongoing for 3/)).toBeInTheDocument();
    expect(screen.getByText(/Resolved after 2.*14/)).toBeInTheDocument();
    expect(screen.getAllByText("Monitoring").length).toBeGreaterThan(0);
    expect(screen.getByRole("img", { name: "Degraded performance" })).toBeInTheDocument();
  });

  it("lists updates newest first with component changes and a postmortem", async () => {
    const { container } = render(<IncidentUpdates updates={openIncident.updates} components={[{ id: "api", name: "API" }]} postmortem="**Root cause** found." />);
    const stages = [...container.querySelectorAll("[data-slot=incident-update]")].map((n) => n.getAttribute("data-stage"));
    expect(stages).toEqual(["monitoring", "investigating"]);
    expect(container.querySelector("[data-slot=incident-update-changes]")).toHaveTextContent("API");
    expect(screen.getByRole("region", { name: "Postmortem" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("renders Markdown without the optional peers, or through renderMarkdown", () => {
    const { container, rerender } = render(
      <IncidentUpdates updates={[]} postmortem={"**Root cause** found.\n\n- [Timeline](https://example.com)\n- `pg_bouncer` limits"} />,
    );
    const basic = container.querySelector("[data-slot=markdown][data-renderer=basic]");
    expect(basic?.querySelector("strong")).toHaveTextContent("Root cause");
    expect(basic?.querySelector("ul a")).toHaveAttribute("href", "https://example.com");
    expect(basic?.querySelector("code")).toHaveTextContent("pg_bouncer");
    rerender(<IncidentUpdates updates={[]} postmortem="**Root cause**" renderMarkdown={(md) => <div data-testid="custom">{md.length}</div>} />);
    expect(screen.getByTestId("custom")).toHaveTextContent("14");
  });

  it("pages through months and says when a day was quiet", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(<IncidentHistory incidents={[openIncident, resolvedIncident]} now={NOW} minMonth="2026-10" components={[{ id: "api", name: "API" }, { id: "payments", name: "Payments" }]} />);
    expect(screen.getByRole("heading", { level: 2, name: "December 2026" })).toBeInTheDocument();
    expect(screen.getByText("Slow API responses")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next month" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByRole("heading", { level: 2, name: "November 2026" })).toBeInTheDocument();
    expect(screen.getByText("No incidents reported this month.")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
    rerender(<IncidentHistory mode="days" days={3} incidents={[openIncident]} now={NOW} />);
    expect(screen.getAllByText("No incidents reported.")).toHaveLength(2);
  });

  it("draws a month calendar as a table", () => {
    render(<UptimeCalendar days={days(30, { 1: { worstStatus: "partial_outage", uptimeRatio: 0.98, downtimeMinutes: 29 } })} month="2026-12" />);
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText(/Dec 13: Partial outage 29 min/)).toBeInTheDocument();
  });
});

describe("MaintenanceNotice", () => {
  it("counts down, and offers a calendar file", () => {
    const { container } = render(<MaintenanceNotice maintenance={maintenance} now={NOW} components={[{ id: "api", name: "API" }]} />);
    expect(container.querySelector("[data-slot=maintenance-notice]")).toHaveAttribute("data-status", "scheduled");
    const link = screen.getByRole("link", { name: "Add to calendar" });
    expect(link.getAttribute("href")).toMatch(/^data:text\/calendar/);
    expect(link).toHaveAttribute("download", "mnt-1.ics");
    expect(screen.getByText(/window/)).toBeInTheDocument();
  });

  it("reads as in progress once the window opens", () => {
    const { container } = render(<MaintenanceNotice maintenance={maintenance} now={NOW + 2 * DAY + 30 * MIN} />);
    expect(container.querySelector("[data-slot=maintenance-notice]")).toHaveAttribute("data-status", "in_progress");
    expect(screen.getByText(/30 min.*elapsed/)).toBeInTheDocument();
  });
});

describe("StatusSubscribe", () => {
  it("validates, sends a code and confirms", async () => {
    const user = userEvent.setup();
    const onSubscribe = vi.fn();
    const onVerify = vi.fn(async ({ code }: { code: string }) => code === "123456");
    const { container } = render(<StatusSubscribe components={items} onSubscribe={onSubscribe} onVerify={onVerify} feeds={{ rss: "https://s.example/rss" }} />);
    expect(await axeViolations(container)).toEqual([]);
    await user.type(screen.getByRole("textbox", { name: "Email" }), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(screen.getByText(/Enter an email address/)).toBeInTheDocument();
    expect(onSubscribe).not.toHaveBeenCalled();
    await user.clear(screen.getByRole("textbox", { name: "Email" }));
    await user.type(screen.getByRole("textbox", { name: "Email" }), "ops@example.com");
    await user.click(screen.getByLabelText("Platform"));
    await user.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(onSubscribe).toHaveBeenCalledWith(expect.objectContaining({ channel: "email", address: "ops@example.com", componentIds: ["web", "api"] }));
    const otp = await screen.findByLabelText("Enter the code we sent");
    await user.type(otp, "000000");
    expect(await screen.findByText(/did not match/)).toBeInTheDocument();
    await user.clear(otp);
    await user.type(otp, "123456");
    expect(await screen.findByText("You are subscribed")).toBeInTheDocument();
  });

  it("checks a group as indeterminate when partly chosen", async () => {
    const user = userEvent.setup();
    render(<StatusSubscribe components={items} />);
    await user.click(screen.getByLabelText("API"));
    expect(screen.getByLabelText("Platform")).toHaveAttribute("data-state", "indeterminate");
  });
});

describe("StatusRegionSwitcher", () => {
  it("uses pills for few options and names trouble", async () => {
    const onValueChange = vi.fn();
    render(<StatusRegionSwitcher regions={[{ id: "eu", label: "Europe", status: "degraded" }, { id: "us", label: "US", status: "operational" }]} onValueChange={onValueChange} />);
    expect(screen.getByRole("navigation", { name: "Status pages" })).toHaveAttribute("data-variant", "tabs");
    expect(screen.getByRole("button", { name: /Europe/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("img", { name: "Degraded performance" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /US/ }));
    expect(onValueChange).toHaveBeenCalledWith("us");
  });

  it("switches to a select past maxTabs", () => {
    const regions = Array.from({ length: 7 }, (_, i) => ({ id: `r${i}`, label: `Region ${i}`, status: "operational" as const }));
    render(<StatusRegionSwitcher regions={regions} />);
    expect(screen.getByRole("navigation")).toHaveAttribute("data-variant", "select");
    expect(screen.getByRole("combobox", { name: "Status pages" })).toBeInTheDocument();
  });
});

describe("In-app status", () => {
  it("hides when all is well and comes back after a dismissed change", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(<SystemStatusBanner status="operational" now={NOW} />);
    expect(container.firstChild).toBeNull();
    rerender(<SystemStatusBanner incidents={[openIncident]} href="/status" now={NOW} />);
    expect(screen.getByRole("region", { name: "System status" })).toHaveTextContent("Slow API responses");
    expect(screen.getByRole("link", { name: /View status/ })).toHaveAttribute("href", "/status");
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("region", { name: "System status" })).toBeNull();
    rerender(<SystemStatusBanner incidents={[{ ...openIncident, impact: "critical" }]} href="/status" now={NOW} />);
    expect(screen.getByRole("region", { name: "System status" })).toHaveAttribute("data-status", "major_outage");
  });

  it("warns about maintenance within the lead time", () => {
    render(<SystemStatusBanner maintenances={[maintenance]} now={NOW + 2 * DAY - 3 * HOUR} />);
    expect(screen.getByRole("region", { name: "System status" })).toHaveTextContent("Database upgrade");
    expect(screen.getByRole("region", { name: "System status" })).toHaveTextContent(/in 3 hours/);
  });

  it("badges the state with words", async () => {
    const { container } = render(
      <>
        <StatusBadge status="operational" href="/status" />
        <StatusBadge status="major_outage" asChild>
          <a href="/s">Status</a>
        </StatusBadge>
        <StatusLegend />
      </>,
    );
    expect(screen.getByRole("link", { name: "All systems normal" })).toHaveAttribute("href", "/status");
    expect(screen.getByRole("link", { name: "Status" })).toHaveAttribute("data-status", "major_outage");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Admin", () => {
  it("composes an update and offers to restore components on resolve", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { container } = render(<IncidentComposer components={items} incident={openIncident} subscriberCounts={{ email: 1204 }} onSubmit={onSubmit} />);
    expect(screen.getByText(/1,204 email/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Post update" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/Write what people see/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Use the update template/ }));
    await user.click(screen.getByRole("button", { name: "Resolve…" }));
    expect(container.querySelector("[data-slot=incident-composer-resolve]")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Resolve incident" }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ id: "inc-1", stage: "resolved", restoreComponents: true, affected: [{ componentId: "api", status: "operational" }], notify: true }),
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it("validates a maintenance window", async () => {
    const user = userEvent.setup();
    render(<IncidentComposer components={items} defaultKind="maintenance" />);
    await user.type(screen.getByLabelText("Title"), "Upgrade");
    await user.click(screen.getByRole("button", { name: "Schedule maintenance" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Set when the window starts and ends.");
  });

  it("reorders and sets a status by hand", async () => {
    const user = userEvent.setup();
    const onItemsChange = vi.fn();
    render(<StatusAdminComponents items={items.slice(0, 1)} onItemsChange={onItemsChange} />);
    await user.click(screen.getByRole("button", { name: "Move Website down" }));
    const moved = onItemsChange.mock.calls.at(-1)![0] as StatusListItem[];
    expect("components" in moved[0]! && moved[0].components.map((c) => c.id)).toEqual(["api", "web"]);
    await user.click(screen.getByRole("button", { name: "Details for API" }));
    expect(screen.getByLabelText("Description")).toHaveValue("Public REST API.");
  });
});

describe("StatusResponseTime", () => {
  it("renders the chart with ranges", () => {
    const points = Array.from({ length: 24 }, (_, i) => ({ at: NOW - (23 - i) * HOUR, p50: 120 + i, p95: 300 + i }));
    render(<StatusResponseTime data={{ "24h": points, "7d": points }} threshold={800} />);
    expect(screen.getByRole("heading", { name: "Response time" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Time range" })).toBeInTheDocument();
    expect(screen.getByText("143 ms")).toBeInTheDocument();
    act(() => {
      fireEvent.click(screen.getByRole("radio", { name: "7 days" }));
    });
  });
});
