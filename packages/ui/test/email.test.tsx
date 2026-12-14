import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createPalettes, resolveRef, themes, toHex } from "@kairos-ds/tokens";
import { describe, expect, it, vi } from "vitest";
import {
  checkEmail,
  EmailButton,
  EmailCallout,
  EmailCode,
  EmailColumn,
  EmailColumns,
  EmailDivider,
  EmailFacts,
  EmailFooter,
  EmailHeading,
  EmailImage,
  EmailItems,
  EmailLayout,
  EmailList,
  EmailPreview,
  EmailProgress,
  EmailText,
  EmailTotals,
  emailDark,
  emailLight,
  emailToText,
  forceEmailScheme,
  renderEmail,
  toEmailColor,
} from "../src/areas/email.ts";
import { axeViolations } from "./axe.ts";

// The docs templates import from the package name; point it at the source.
vi.mock("@kairos-ds/ui", async () => ({
  ...(await import("../src/areas/email.ts")),
  ...(await import("../src/lib/format.ts")),
}));

const sample = (
  <EmailLayout
    subject="Your sign-in code"
    preheader="Your code is 482 913"
    brand={{ name: "Fernhill", href: "https://fernhill.example" }}
    locale="de-DE"
    footer={<EmailFooter reason="You get this because you asked to sign in." unsubscribeHref="https://fernhill.example/unsubscribe" company="Fernhill Ltd" address="1 Main St" />}
  >
    <EmailHeading>Your sign-in code</EmailHeading>
    <EmailText>Enter this code on **the sign-in page**. Help: https://fernhill.example/help.</EmailText>
    <EmailCode note="Expires in 10 minutes">482913</EmailCode>
    <EmailButton href="https://fernhill.example/login?t=a&b=1" fallback="Button not working? Paste this link:">Sign in</EmailButton>
    <EmailFacts rows={[{ label: "Device", value: "Firefox on Linux" }]} />
    <EmailItems currency="EUR" items={[{ name: "Mug", quantity: 2, unitPrice: 14 }]} />
    <EmailTotals currency="EUR" subtotal={28} shipping={0} total={28} />
    <EmailProgress current={1} steps={[{ label: "Ordered" }, { label: "Shipped" }, { label: "Delivered" }]} />
    <EmailCallout tone="warning">Check the address.</EmailCallout>
    <EmailColumns>
      <EmailColumn>
        <EmailImage src="https://cdn.example/a.png" alt="A mug" width={240} height={160} />
      </EmailColumn>
      <EmailColumn>
        <EmailText>Second column</EmailText>
      </EmailColumn>
    </EmailColumns>
    <EmailDivider />
    <EmailList ordered items={["Open the app", "Paste the code"]} />
  </EmailLayout>
);

describe("email-kit", () => {
  it("renders table HTML with inline light colours, a dark sheet and Outlook VML", async () => {
    const { html, subject, preheader } = await renderEmail(sample);
    expect(html.startsWith("<!DOCTYPE html><html")).toBe(true);
    expect(html).toContain('lang="en"');
    expect(html).toContain('role="presentation"');
    expect(html).toContain(emailLight.card);
    expect(html).toContain("@media (prefers-color-scheme:dark)");
    expect(html).toContain(`[data-ogsc] .k-card{background-color:${emailDark.card}`);
    expect(html).toContain("<!--[if mso]><v:roundrect");
    expect(html).toContain("<!--[if mso]><table role=\"presentation\" width=\"600\"");
    expect(html).not.toContain("kairos-raw");
    expect(html).not.toContain("data-k=");
    expect(subject).toBe("Your sign-in code");
    expect(preheader).toBe("Your code is 482 913");
    expect(checkEmail(html)).toMatchObject({ ok: true, issues: [] });
  });

  it("formats money in the layout's locale", async () => {
    const { html } = await renderEmail(sample);
    expect(html).toContain("28,00 €");
  });

  it("produces a plain-text twin that keeps links, codes and totals", async () => {
    const { text } = await renderEmail(sample);
    expect(text).toContain("Your sign-in code");
    expect(text).toContain("482913");
    expect(text).toContain("Sign in: https://fernhill.example/login?t=a&b=1");
    expect(text).toContain("Device: Firefox on Linux");
    expect(text).toMatch(/Total: 28,00\s€/);
    expect(text).toContain("Shipping: Free");
    expect(text).toContain("✓ Ordered · Done");
    expect(text).toContain("● Shipped · Now");
    expect(text).toContain("Heads up");
    expect(text).toContain("1. Open the app");
    expect(text).toContain("----------");
    expect(text).toContain("Unsubscribe (https://fernhill.example/unsubscribe)");
    expect(text).toContain("https://fernhill.example/help.");
    expect(text).not.toMatch(/<[a-z]/i);
  });

  it("supports RTL, no dark sheet and brand colours given as oklch", async () => {
    const { html } = await renderEmail(
      <EmailLayout lang="ar" dir="rtl" preheader="x" theme={{ dark: null, light: { primary: "oklch(0.55 0.2 350)" } }}>
        <EmailButton href="https://x.example">Go</EmailButton>
      </EmailLayout>,
    );
    expect(html).toContain('dir="rtl"');
    expect(html).not.toContain("prefers-color-scheme");
    expect(html).not.toContain("oklch");
    expect(html).toContain(toEmailColor("oklch(0.55 0.2 350)"));
  });

  it("toEmailColor converts oklch and refuses variables", () => {
    expect(toEmailColor("oklch(1 0 0)")).toBe("#ffffff");
    expect(toEmailColor("oklch(0% 0 0)")).toBe("#000000");
    expect(toEmailColor("#123456")).toBe("#123456");
    expect(() => toEmailColor("var(--primary)")).toThrow();
  });

  it("emailToText handles plain links and entities", () => {
    expect(emailToText('<p>A &amp; B <a href="https://a.example">docs</a></p>')).toBe("A & B docs (https://a.example)\n");
  });

  it("keeps the literal colours in sync with @kairos-ds/tokens", () => {
    const palettes = createPalettes();
    const hex = (theme: "light" | "dark", name: keyof typeof themes.light) => toHex(resolveRef(themes[theme][name], palettes));
    for (const [theme, p] of [["light", emailLight], ["dark", emailDark]] as const) {
      expect(p.background).toBe(hex(theme, "background"));
      expect(p.card).toBe(hex(theme, "card"));
      expect(p.foreground).toBe(hex(theme, "foreground"));
      expect(p.muted).toBe(hex(theme, "muted-foreground"));
      expect(p.border).toBe(hex(theme, "border"));
      expect(p.raised).toBe(hex(theme, "raised"));
      expect(p.rule).toBe(hex(theme, "rule"));
      expect(p.primary).toBe(hex(theme, "primary"));
      expect(p.primaryForeground).toBe(hex(theme, "primary-foreground"));
      expect(p.info).toBe(hex(theme, "info"));
      expect(p.success).toBe(hex(theme, "success"));
      expect(p.destructive).toBe(hex(theme, "destructive"));
    }
  });
});

describe("checkEmail", () => {
  it("flags what breaks mail clients", () => {
    const bad =
      '<html><body><div style="display:flex;position:absolute;color:var(--x);background:oklch(0.5 0.1 20)"><img src="a.png"><a href="#" class="k-btn">Go</a><a href="https://x.example"></a><script></script></div></body></html>';
    const rules = checkEmail(bad).issues.map((i) => i.rule);
    expect(rules).toEqual(
      expect.arrayContaining(["css-variables", "modern-color", "flex-grid", "position", "script", "img-alt", "img-width", "preheader", "lang", "button-href", "empty-link"]),
    );
    expect(checkEmail(bad).ok).toBe(false);
    expect(checkEmail(`<html lang="en">${"x".repeat(110_000)}</html>`).issues.some((i) => i.rule === "size")).toBe(true);
  });
});

describe("email templates (docs blocks)", async () => {
  const { emailTemplates } = await import("../../../apps/docs/app/docs/_demos/email-templates.tsx");
  for (const [key, template] of Object.entries(emailTemplates)) {
    it(`${key} renders, passes checkEmail and has a text twin`, async () => {
      const { html, text, subject, preheader } = await renderEmail(template.render());
      const report = checkEmail(html);
      expect(report.issues).toEqual([]);
      expect(report.bytes).toBeLessThan(102 * 1024);
      expect(subject).toBeTruthy();
      expect(preheader).toBeTruthy();
      expect(text.length).toBeGreaterThan(80);
      expect(text).not.toMatch(/<[a-z]/i);
    });
  }
});

describe("EmailPreview", () => {
  it("frames the HTML, switches width and scheme, shows the text twin and the check", async () => {
    const user = userEvent.setup();
    const { html, text } = await renderEmail(sample);
    const { container } = render(<EmailPreview html={html} text={text} subject="Your sign-in code" from="Fernhill" />);
    const frame = container.querySelector("iframe")!;
    expect(frame).toHaveAttribute("title", "Email preview");
    expect(frame.getAttribute("sandbox")).not.toContain("allow-scripts");
    expect(frame.getAttribute("srcdoc")).toContain("@media not all");
    await user.click(screen.getByRole("radio", { name: "Dark" }));
    expect(container.querySelector("iframe")!.getAttribute("srcdoc")).toContain("@media all");
    await user.click(screen.getByRole("radio", { name: "Forced dark" }));
    expect(container.querySelector("iframe")!.getAttribute("srcdoc")).toContain("invert(1)");
    await user.click(screen.getByRole("radio", { name: "Phone width" }));
    expect(container.querySelector("[data-slot=email-preview]")).toHaveAttribute("data-width", "mobile");
    expect(screen.getByText("No issues found")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Plain text" }));
    expect(screen.getByText(/Sign in: https/)).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("forceEmailScheme rewrites only the dark query", () => {
    expect(forceEmailScheme("@media (prefers-color-scheme:dark){a{}}", "dark")).toBe("@media all{a{}}");
  });
});
