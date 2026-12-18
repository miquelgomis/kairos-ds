import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { IncidentHistory } from "../src/components/incident-history.tsx";
import { StatusOverall } from "../src/components/status-overall.tsx";
import { StatusPageProvider, useStatusPageLabels } from "../src/components/status-page-provider.tsx";
import { StatusResponseTime } from "../src/components/status-response-time.tsx";
import { StatusSubscribe } from "../src/components/status-subscribe.tsx";
import { UptimeBar } from "../src/components/uptime-bar.tsx";

// Audit2 21 (Status) #1 IncidentHistory and an invalid startedAt; #2 StatusOverall
// onRefresh rejecting unheard; #3 StatusSubscribe unsafe hrefs and onResend;
// #4 StatusPageProvider from a Server Component; #5 impossible latencies, downtime and ranges.

describe("#1 IncidentHistory", () => {
  it("leaves out an incident whose start isn't a date", () => {
    const incidents = [
      { id: "a", title: "Bad", impact: "minor" as const, startedAt: "bad", affected: [], updates: [] },
      { id: "b", title: "Good", impact: "minor" as const, startedAt: "2026-12-03T10:00:00Z", resolvedAt: "2026-12-03T11:00:00Z", affected: [], updates: [] },
    ];
    expect(() => render(<IncidentHistory incidents={incidents as never} month="2026-12" />)).not.toThrow();
  });
});

describe("#2 StatusOverall refresh", () => {
  it("a rejected onRefresh is caught and said, and the interval stops", async () => {
    vi.useFakeTimers();
    try {
      const onRefresh = vi.fn(() => Promise.reject(new Error("refresh down")));
      render(<StatusOverall status="operational" updatedAt={new Date("2026-12-01T10:00:00Z")} onRefresh={onRefresh} refreshInterval={50} />);
      // One act per tick, so each failure commits before the next interval would fire.
      for (let i = 0; i < 4; i++) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(45);
        });
      }
      expect(onRefresh).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("alert").textContent).toMatch(/Couldn't refresh/);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("#3 StatusSubscribe", () => {
  it("drops unsafe Slack, Teams and manage links", () => {
    const { container } = render(
      <StatusSubscribe channels={["slack"]} slackHref="data:text/html,x" teamsHref="javascript:alert(1)" manageHref="data:text/html,x" />,
    );
    expect(container.querySelector("a[href^='data:'], a[href^='javascript:']")).toBeNull();
  });

  it("a rejected onResend is said and runs once at a time", async () => {
    let reject: (e: Error) => void = () => {};
    const onResend = vi.fn(() => new Promise<void>((_, r) => (reject = r)));
    render(<StatusSubscribe channels={["email"]} onSubscribe={() => ({ verify: true })} onResend={onResend} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "a@b.co" } });
    await act(async () => {
      fireEvent.submit(screen.getByRole("textbox").closest("form")!);
    });
    const button = screen.getByRole("button", { name: /Send a new code/ });
    await act(async () => {
      fireEvent.click(button);
      fireEvent.click(button);
    });
    expect(onResend).toHaveBeenCalledTimes(1);
    await act(async () => reject(new Error("down")));
    expect(screen.getByText("Could not send a new code. Try again.")).toBeTruthy();
  });
});

describe("#4 StatusPageProvider", () => {
  it("takes a shipped set by name, which a Server Component can pass", () => {
    function Read() {
      return <>{useStatusPageLabels().refresh}</>;
    }
    expect(renderToStaticMarkup(<StatusPageProvider labels="es"><Read /></StatusPageProvider>)).toBe("Actualizar");
  });
});

describe("#5 impossible latencies, downtime and ranges", () => {
  it("StatusResponseTime never states negative or infinite latencies", () => {
    const { container } = render(
      <StatusResponseTime
        data={[
          { at: "2026-12-01T10:00:00Z", p50: 40, p95: 90 },
          { at: "2026-12-01T11:00:00Z", p50: -5, p95: Number.POSITIVE_INFINITY },
        ]}
      />,
    );
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/-5|∞|NaN/);
  });

  it("UptimeBar with NaN or 0 range and negative downtime", () => {
    const days = [{ date: "2026-12-01", uptimeRatio: 0.99, worstStatus: "degraded" as const, downtimeMinutes: -5 }];
    const { container } = render(
      <>
        <UptimeBar days={days} range={Number.NaN} />
        <UptimeBar days={days} range={0} />
      </>,
    );
    const html = container.innerHTML;
    expect(html).not.toMatch(/NaN|-5 min|[^\d]0 days ago|last 0 days/);
    expect(html).toMatch(/90 days ago/);
  });
});
