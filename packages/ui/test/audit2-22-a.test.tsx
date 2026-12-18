import { describe, expect, it } from "vitest";
import { EmailItems, EmailLayout, EmailTotals, renderEmail } from "../src/components/email-kit.tsx";

// Audit2 22 (Email) #1: NaN/Infinity amounts printed as money ("€NaN", "€∞"), and an
// invalid currency or locale threw a RangeError that took renderEmail down.

describe("EmailItems and EmailTotals", () => {
  it("never print impossible amounts", async () => {
    const { html, text } = await renderEmail(
      <EmailLayout subject="Order">
        <EmailItems
          currency="EUR"
          items={[
            { name: "A", quantity: Number.NaN, unitPrice: Number.NaN },
            { name: "B", unitPrice: Number.POSITIVE_INFINITY },
          ]}
        />
        <EmailTotals currency="EUR" subtotal={Number.NaN} shipping={Number.POSITIVE_INFINITY} total={Number.NEGATIVE_INFINITY} />
      </EmailLayout>,
    );
    for (const out of [html, text]) expect(out).not.toMatch(/NaN|∞|Infinity/);
    expect(text).toContain("—");
  });

  it("survive a currency and a locale Intl can't read", async () => {
    const { text } = await renderEmail(
      <EmailLayout subject="Order">
        <EmailItems currency="EURO" locale="xx-INVALID-!" items={[{ name: "A", quantity: 2, unitPrice: 10 }]} />
        <EmailTotals currency="EURO" locale="xx-INVALID-!" total={20} />
      </EmailLayout>,
    );
    expect(text).toMatch(/20/);
    expect(text).toMatch(/EURO/);
  });
});
