import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "../src/components/locale-provider.tsx";
import { NotificationCenter, relativeTime } from "../src/components/notification-center.tsx";

/* -------------------------------------------------------------------------- */
/* NotificationCenter follows LocaleProvider                                   */
/* -------------------------------------------------------------------------- */

describe("NotificationCenter locale", () => {
  const now = Date.now();
  const items = [
    { id: "n1", title: "Despliegue pendiente", time: now - 4 * 60_000 },
    { id: "n2", title: "Evaluación terminada", time: now - 10_000, read: true },
  ];

  it("writes relative times in the LocaleProvider's language", async () => {
    const user = userEvent.setup();
    render(
      <LocaleProvider locale="es-ES">
        <NotificationCenter notifications={items} />
      </LocaleProvider>,
    );
    await user.click(screen.getByRole("button", { name: /Notifications/ }));
    const dialog = await screen.findByRole("dialog");
    const times = within(dialog).getAllByText((_, el) => el?.tagName === "TIME").map((el) => el.textContent);
    expect(times).toEqual([relativeTime(now - 4 * 60_000, now, "es-ES"), relativeTime(now - 10_000, now, "es-ES")]);
    expect(times[0]).toMatch(/^hace 4 min/);
    expect(times[1]).toBe("ahora");
  });

  it("keeps the English output without a provider", () => {
    expect(relativeTime(now - 5 * 60_000, now)).toBe("5 min. ago");
    expect(relativeTime(now - 10_000, now)).toBe("now");
    expect(relativeTime(new Date("2026-01-03T12:00:00Z"), new Date("2026-03-01T12:00:00Z").getTime(), "en-US", "UTC")).toBe("Jan 3");
    expect(relativeTime(new Date("2026-01-03T12:00:00Z"), new Date("2026-03-01T12:00:00Z").getTime(), "es-ES", "UTC")).toBe("3 ene");
  });

  it("takes every string from labels", async () => {
    const user = userEvent.setup();
    render(
      <NotificationCenter
        notifications={items}
        onMarkAllRead={() => {}}
        labels={{
          title: "Avisos",
          trigger: (title, unread) => `${title}, ${unread} sin leer`,
          filter: "Mostrar",
          all: "Todos",
          unread: (n) => `Sin leer ${n}`,
          markAllRead: "Marcar todo como leído",
          unreadRow: "Sin leer",
        }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Avisos, 1 sin leer" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Avisos" })).toBeInTheDocument();
    expect(within(dialog).getByRole("group", { name: "Mostrar" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Todos" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Sin leer 1" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Marcar todo como leído" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: /Despliegue pendiente.*Sin leer/ })).toBeInTheDocument();
  });
});
