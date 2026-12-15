import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { describeChart } from "../src/lib/chart-core.tsx";
import { budgetFile, scanComponents } from "./english-scan.ts";
import { Cart, CartItemRemoved, CartSubtotal } from "../src/components/cart.tsx";
import { CheckoutSteps } from "../src/components/checkout-steps.tsx";
import { ContextWindow } from "../src/components/context-window.tsx";
import { LocaleProvider } from "../src/components/locale-provider.tsx";
import { NotificationCenter, relativeTime } from "../src/components/notification-center.tsx";
import { ProductGridHeader } from "../src/components/product-grid.tsx";
import { SignInForm } from "../src/components/sign-in-form.tsx";
import { SidebarProvider, SidebarTrigger } from "../src/components/sidebar.tsx";
import { StatDelta } from "../src/components/stat.tsx";
import { UsageMeter } from "../src/components/usage-meter.tsx";
import { WordCount } from "../src/components/word-count.tsx";
import { YearPicker } from "../src/components/year-picker.tsx";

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

/* -------------------------------------------------------------------------- */
/* labels: every component touched by the audit takes its words from props     */
/* -------------------------------------------------------------------------- */

describe("labels", () => {
  it("SignInForm reads labels and keeps English by default", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SignInForm />);
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show password" })).toBeInTheDocument();
    rerender(
      <SignInForm
        labels={{
          email: "Correo",
          password: "Contraseña",
          submit: "Entrar",
          remember: "Mantener la sesión",
          emailRequired: "Escribe tu correo.",
          passwordInput: { showPassword: "Mostrar contraseña", show: "Mostrar" },
        }}
      />,
    );
    expect(screen.getByLabelText("Correo")).toBeInTheDocument();
    expect(screen.getByText("Mantener la sesión")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mostrar contraseña" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(screen.getByText("Escribe tu correo.")).toBeInTheDocument();
  });

  it("WordCount gets raw and formatted counts in the locale", () => {
    const { rerender } = render(<WordCount text="uno dos tres cuatro cinco seis" />);
    expect(screen.getByText("6 words")).toBeInTheDocument();
    rerender(
      <LocaleProvider locale="es-ES">
        <WordCount text="uno dos tres cuatro cinco seis" labels={{ words: (n, f) => `${f} ${n === 1 ? "palabra" : "palabras"}`, readingTime: (_n, f) => `${f} min de lectura` }} />
      </LocaleProvider>,
    );
    expect(screen.getByText("6 palabras")).toBeInTheDocument();
    expect(screen.getByText("1 min de lectura")).toBeInTheDocument();
  });

  it("ProductGridHeader formats the count in the locale and words it from labels", () => {
    render(
      <LocaleProvider locale="es-ES">
        <ProductGridHeader count={12345} labels={{ results: (n, f) => `${f} ${n === 1 ? "resultado" : "resultados"}` }} />
      </LocaleProvider>,
    );
    expect(screen.getByText("12.345 resultados")).toHaveAttribute("role", "status");
  });

  it("CheckoutSteps and Stepper take their words from labels", () => {
    render(
      <CheckoutSteps
        steps={[{ id: "cart", label: "Cesta" }, { id: "pay", label: "Pago" }]}
        current="pay"
        labels={{ title: "Progreso del pedido", position: (c, t) => `Paso ${c} de ${t}`, status: { complete: "Hecho", current: "Paso actual" } }}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Progreso del pedido" })).toBeInTheDocument();
    expect(screen.getByText("Paso 2 de 2")).toBeInTheDocument();
    expect(screen.getByText("Hecho:")).toBeInTheDocument();
  });

  it("SidebarProvider labels name the trigger", () => {
    render(
      <SidebarProvider labels={{ toggle: "Mostrar u ocultar el menú" }}>
        <SidebarTrigger />
      </SidebarProvider>,
    );
    expect(screen.getByRole("button", { name: "Mostrar u ocultar el menú" })).toBeInTheDocument();
  });

  it("YearPicker takes its placeholder from labels", () => {
    render(<YearPicker labels={{ placeholder: "Elige un año" }} />);
    expect(screen.getByRole("button", { name: /Elige un año/ })).toBeInTheDocument();
  });

  it("Cart passes its labels to its parts", () => {
    render(
      <Cart labels={{ cart: "Cesta", removed: (t) => `${t} eliminado.`, undo: "Deshacer", subtotal: "Subtotal", items: (n) => ` · ${n} artículos` }}>
        <ul>
          <CartItemRemoved title="Camisa" onUndo={() => {}} focusUndo={false} />
        </ul>
        <CartSubtotal amount={10} itemCount={3} currency="EUR" note={null} />
      </Cart>,
    );
    expect(screen.getByRole("region", { name: "Cesta" })).toBeInTheDocument();
    expect(screen.getByText("Camisa eliminado.")).toHaveAttribute("role", "status");
    expect(screen.getByRole("button", { name: "Deshacer" })).toBeInTheDocument();
    expect(screen.getByText("· 3 artículos", { exact: false })).toBeInTheDocument();
  });

  it("number formats follow the locale in the agent meters", () => {
    render(
      <LocaleProvider locale="de-DE">
        <ContextWindow segments={[{ id: "a", label: "Chat", value: 1500 }]} max={200_000} />
        <UsageMeter label="Budget" value={1500} max={200_000} locale="de-DE" />
        <StatDelta value={0.125} locale="de-DE" />
      </LocaleProvider>,
    );
    const meters = screen.getAllByRole("meter");
    expect(meters[0]).toHaveAttribute("aria-valuetext", expect.stringContaining("1500 of 200.000 tokens"));
    expect(meters[1]).toHaveAttribute("aria-valuetext", expect.stringContaining("of 200.000"));
    expect(screen.getByText("12,5%")).toBeInTheDocument();
  });

  it("describeChart builds its sentence from labels", () => {
    const data = [{ m: "ene", v: 1 }, { m: "feb", v: 3 }];
    const base = { kind: "Bar chart", data, index: "m", series: [{ key: "v", label: "Ventas" }], format: String, locale: "es-ES" };
    expect(describeChart(base)).toBe("Bar chart, Ventas, 2 points from ene to feb, highest feb 3, lowest ene 1.");
    expect(
      describeChart({
        ...base,
        labels: {
          kind: "Gráfico de barras",
          range: (n, a, b) => `${n} puntos de ${a} a ${b}`,
          highest: (n, v) => `máximo ${n} ${v}`,
          lowest: (n, v) => `mínimo ${n} ${v}`,
        },
      }),
    ).toBe("Gráfico de barras, Ventas, 2 puntos de ene a feb, máximo feb 3, mínimo ene 1.");
  });
});

/* -------------------------------------------------------------------------- */
/* Guards over the source                                                      */
/* -------------------------------------------------------------------------- */

const src = resolve(import.meta.dirname, "../src");

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith(".meta.ts") ? [path] : [];
  });
}

/** Source without comments, so prose about "en" never trips the guards. */
function code(file: string) {
  return readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

describe("locale guard", () => {
  // Intl or toLocale* with a literal English tag, or with no tag at all (the
  // runtime's locale, which differs between server and browser).
  const pattern =
    /\bIntl\.[A-Za-z]+\(\s*(\[\s*)?["'`]en(-[A-Za-z]{2})?["'`]|\.toLocale(Date|Time)?String\(\s*(["'`]en|\)|undefined)|\bIntl\.[A-Za-z]+\(\s*(\)|undefined)/g;
  // Calls where the tag cannot change the output, each with its reason.
  const allowed: Record<string, string> = {
    'Intl.DateTimeFormat("en-CA"': "ISO yyyy-mm-dd day keys, never shown",
    'Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()': "reads a currency's minor digits, which no locale changes",
    'Intl.Segmenter(undefined, { granularity: "grapheme"': "grapheme clusters are the same in every locale",
  };

  it("no component formats with a hard-coded English or runtime locale", () => {
    const offenders: string[] = [];
    for (const file of sources(src)) {
      const text = code(file);
      for (const match of text.matchAll(pattern)) {
        const rest = text.slice(match.index, match.index + 120).replace(/\s+/g, " ");
        if (Object.keys(allowed).some((ok) => rest.startsWith(ok))) continue;
        offenders.push(`${relative(src, file)}: ${rest.slice(0, 80)}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("labels guard", () => {
  // Components that still have an English aria-label literal and no labels
  // prop. Translate one and remove it from this list; never add to it: a new
  // component with built-in words takes labels (see LocaleProvider's docs).
  const known = new Set(
    `account-switcher artifact audit-log avatar-upload banner carousel change-review color-picker combobox comment-composer-lite
    comparison-table handoff tag-input cookie-consent cover-image-picker csv-import currency-input data-table-bulk-actions data-table-column-header
    data-table-filter-builder data-table-toolbar data-table-view-options date-picker date-range-picker date-time-picker
    editor-bubble-menu editor-image-block editor-toolbar email-preview embed-block hero-carousel image-upload interrupt
    keyboard-shortcuts lightbox-carousel link-editor markdown members-list message-attachments org-switcher pagination
    passkey-manager plan-review post-settings-panel pricing-table product-gallery profile-completeness prompt-input publish-panel
    review-filters review-highlights review-inbox review-moderation-queue review-summary review-wall revision-history
    run-timeline seo-preview settings-nav settings-section slash-command-menu status-subscribe story-viewer time-picker toast
    transfer-list two-factor-setup video web-preview`
      .split(/\s+/)
      .filter(Boolean),
  );

  it("no new component hard-codes an English aria-label without a labels prop", () => {
    const fresh: string[] = [];
    for (const file of readdirSync(join(src, "components"))) {
      if (!file.endsWith(".tsx")) continue;
      const text = code(join(src, "components", file));
      if (/\blabels\b|Labels\b/.test(text)) continue;
      if (!/aria-label="[A-Z][a-z]/.test(text)) continue;
      const name = file.replace(/\.tsx$/, "");
      if (!known.has(name)) fresh.push(name);
    }
    expect(fresh).toEqual([]);
  });
});

describe("English strings ratchet", () => {
  // english-strings.json is the number of English strings each component still writes itself
  // (JSX text, aria-label, title, placeholder, announce()…, see english-scan.ts). It may only go
  // down: translate a component, then run `node test/english-scan.ts --write`. A component
  // missing from the file must hard-code none: take its words from a `labels` prop.
  const budget = JSON.parse(readFileSync(budgetFile, "utf8")) as Record<string, number>;

  it("no component hard-codes more English than its budget", () => {
    const over: string[] = [];
    for (const [name, strings] of scanComponents()) {
      const allowed = budget[name] ?? 0;
      if (strings.length > allowed) over.push(`${name}: ${strings.length} > ${allowed} (${strings.slice(0, 3).map((x) => JSON.stringify(x)).join(", ")}…)`);
    }
    expect(over).toEqual([]);
  });
});
