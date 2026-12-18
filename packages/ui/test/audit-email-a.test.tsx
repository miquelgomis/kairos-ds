/*
 * Audit 22 (Email, 0.4.17), ALTA 1: in a Next route handler the email
 * components get React's server-component build, which has neither
 * createContext nor useContext, while react-dom/server renders with the
 * regular build. Simulate that: this file's "react" lacks both, the renderer
 * (loaded from node_modules) keeps the real one.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("react", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("react");
  // Present but undefined: vitest's mock throws on keys it does not define.
  const serverBuild: Record<string, unknown> = { ...actual, createContext: undefined, useContext: undefined };
  return { ...serverBuild, default: serverBuild };
});

const { EmailButton, EmailItems, EmailLayout, EmailText, EmailTotals, renderEmail } = await import("../src/components/email-kit.tsx");

describe("renderEmail with React's server-component build", () => {
  it("renders without createContext or useContext", async () => {
    const React = await import("react");
    expect((React as Record<string, unknown>).createContext).toBeUndefined();

    const { html, text, subject } = await renderEmail(
      <EmailLayout subject="Order 42" preheader="On its way" lang="es" dir="rtl" locale="de-DE" brand={{ name: "Shop", href: "https://example.com" }}>
        <EmailText>Hello</EmailText>
        <EmailItems currency="EUR" items={[{ name: "Mug", unitPrice: 12.5, quantity: 2 }]} />
        <EmailTotals currency="EUR" total={25} />
        <EmailButton href="https://example.com/orders/42">Track</EmailButton>
      </EmailLayout>,
    );
    expect(subject).toBe("Order 42");
    expect(html).toContain('dir="rtl"');
    // EmailLayout's locale reaches the blocks without context.
    expect(text).toMatch(/(^|\s)25,00\s?€/);
    expect(text).toContain("Track: https://example.com/orders/42");
  });

  it("applies renderEmail's options without context", async () => {
    const { text } = await renderEmail(
      <EmailLayout>
        <EmailTotals currency="EUR" total={25} />
      </EmailLayout>,
      { locale: "de-DE" },
    );
    expect(text).toMatch(/(^|\s)25,00\s?€/);
  });
});
