import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  Combobox,
  COUNTRY_CODES,
  ComplianceFacts,
  CountryFlag,
  CountryLabel,
  DomainVerification,
  FactValue,
  Field,
  FieldLabel,
  FlagGroup,
  getCountryOptions,
  LocaleProvider,
  resolveCountryCodes,
  VerificationBadge,
  VerificationCriteria,
} from "../src/index.ts";
import { FLAG_CODES, getFlagDrawing } from "../src/lib/flags.ts";
import { axeViolations } from "./axe.ts";

describe("Country flags", () => {
  it("draws every ISO country, XK and EU", () => {
    expect(COUNTRY_CODES.length).toBe(250);
    for (const code of COUNTRY_CODES) {
      const drawing = getFlagDrawing(code);
      expect(drawing, code).not.toBeNull();
      expect(drawing!.nodes.length, code).toBeGreaterThan(0);
    }
    expect(FLAG_CODES).toContain("EU");
    expect(new Set(FLAG_CODES)).toEqual(new Set([...COUNTRY_CODES, "EU"]));
  });

  it("names the flag in the provider's locale and hides it when decorative", async () => {
    const { container } = render(
      <LocaleProvider locale="es-ES">
        <CountryFlag code="de" />
        <CountryFlag code="FR" decorative />
        <CountryLabel code="JP" />
      </LocaleProvider>,
    );
    expect(screen.getByRole("img", { name: "Alemania" })).toHaveAttribute("data-code", "DE");
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(screen.getByText("Japón")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("square crop and unknown codes", () => {
    render(<><CountryFlag code="SE" ratio="1:1" size={24} /><CountryFlag code="ZZ" label="Unknown country" /></>);
    const se = screen.getByRole("img", { name: "Sweden" });
    expect(se).toHaveStyle({ width: "24px", height: "24px" });
    expect(screen.getByRole("img", { name: "Unknown country" })).toHaveAttribute("data-missing");
  });

  it("flag group shows codes, speaks names and lists the overflow", async () => {
    const { container } = render(<FlagGroup label="Ships from" codes={["DE", "FI", "BR", "JP", "CA"]} max={2} />);
    const list = screen.getByRole("list", { name: "Ships from" });
    expect(within(list).getByText("Germany")).toHaveClass("sr-only");
    const more = screen.getByRole("button", { name: /3 more: Brazil, Japan(,)? and Canada/ });
    expect(more).toHaveTextContent("+3");
    await userEvent.click(more);
    expect(await screen.findByText("Canada")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Country options for Combobox", () => {
  it("expands presets and continents", () => {
    expect(resolveCountryCodes(["EU"])).toHaveLength(27);
    expect(resolveCountryCodes(["EEA+CH+UK"])).toEqual(expect.arrayContaining(["CH", "GB", "NO", "IS", "LI"]));
    expect(resolveCountryCodes(["oceania", "us"])).toEqual(expect.arrayContaining(["AU", "NZ", "US"]));
  });

  it("searches localized and English names and codes, inside a Field with a hidden input", async () => {
    const onChange = vi.fn();
    render(
      <form data-testid="form">
        <Field>
          <FieldLabel>Country</FieldLabel>
          <Combobox name="country" options={getCountryOptions({ locale: "de-DE", priority: ["AT"] })} onValueChange={onChange} placeholder="Choose" searchPlaceholder="Search countries" />
        </Field>
      </form>,
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Country" }));
    const search = screen.getByRole("combobox", { name: "Search countries" });
    await userEvent.type(search, "Germany");
    expect(screen.getByRole("option", { name: /Deutschland/ })).toBeInTheDocument();
    await userEvent.clear(search);
    await userEvent.type(search, "osterreich");
    await userEvent.click(screen.getByRole("option", { name: /Österreich/ }));
    expect(onChange).toHaveBeenCalledWith("AT");
    const hidden = screen.getByTestId("form").querySelector('input[name="country"]') as HTMLInputElement;
    expect(hidden.value).toBe("AT");
  });

  it("groups by continent when asked", () => {
    const options = getCountryOptions({ allow: ["FR", "JP", "BR"], groupByRegion: true });
    expect(options.map((o) => [o.value, o.group])).toEqual([["FR", "Europe"], ["BR", "Americas"], ["JP", "Asia"]]);
  });
});

describe("VerificationBadge levels", () => {
  const now = new Date(2026, 5, 1);

  it("tiered seal says its level, dates and methodology", async () => {
    const { container } = render(
      <VerificationBadge level={2} of={3} levelName="Business checked" verifiedAt={new Date(2026, 0, 10)} expiresAt={new Date(2027, 0, 10)} methodologyHref="/how" now={now} />,
    );
    const button = screen.getByRole("button", { name: "Business checked, level 2 of 3: details" });
    expect(button).toHaveAttribute("data-status", "verified");
    expect(button.querySelectorAll('[data-state="filled"]')).toHaveLength(2);
    await userEvent.click(button);
    expect(await screen.findByText(/Valid until/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "How verification works" })).toHaveAttribute("href", "/how");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("an expired check says expired and never overclaims", () => {
    render(<VerificationBadge level={3} of={3} levelName="Fully checked" expiresAt={new Date(2026, 0, 1)} now={now} />);
    const badge = screen.getByRole("button", { name: "Fully checked expired: details" });
    expect(badge).toHaveAttribute("data-status", "expired");
  });

  it("unverified lists what is missing", async () => {
    render(<VerificationBadge status="unverified" level={0} of={3} missing={["Company registry", "Address"]} basis="Information given by the seller." />);
    await userEvent.click(screen.getByRole("button", { name: "Not verified: details" }));
    expect(await screen.findByText("Company registry")).toBeInTheDocument();
    expect(screen.getByText("Not checked yet")).toBeInTheDocument();
  });

  it("criteria table reads as a table with row headers", async () => {
    const { container } = render(
      <VerificationCriteria
        caption="Verification criteria"
        levels={["Basic", "Identity", "Business"]}
        criteria={[
          { level: 1, criterion: "Email confirmed", status: "met", checkedAt: new Date(2026, 2, 1) },
          { level: 2, criterion: "Government ID", status: "pending" },
          { level: 3, criterion: "Company registry", status: "unchecked" },
        ]}
      />,
    );
    const table = screen.getByRole("table", { name: "Verification criteria" });
    expect(within(table).getByRole("rowheader", { name: "Government ID" })).toBeInTheDocument();
    expect(within(table).getByText("Checking")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ComplianceFacts", () => {
  it("unknown and no look and read differently; undefined rows are omitted", async () => {
    const { container } = render(
      <ComplianceFacts
        headquarters="NL"
        dataLocation={{ countries: ["NL", "IE"], provider: null }}
        documents={[
          { label: "Privacy policy", value: "/privacy" },
          { label: "Returns policy", value: false },
          { label: "Insurance certificate", value: null },
        ]}
        certifications={[{ name: "ISO 9001", source: "declared" }, { name: "Fair trade", source: "verified", verifiedAt: new Date(2026, 1, 2) }]}
        facts={[{ id: "insured", label: "Insured", value: true }]}
      />,
    );
    expect(screen.getByRole("link", { name: /Privacy policy/ })).toHaveAttribute("href", "/privacy");
    expect(screen.getByText("None published").closest("[data-slot=fact-value]")).toHaveAttribute("data-state", "no");
    expect(screen.getAllByText("Unknown").length).toBe(2);
    expect(screen.getByText("Declared by vendor")).toBeInTheDocument();
    expect(container.querySelector('[data-fact="certifications"]')).not.toBeNull();
    expect(container.querySelector('[data-fact="headquarters"]')).not.toBeNull();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("FactValue states", () => {
    render(<><FactValue value={true} /><FactValue value={false} /><FactValue value={null} /></>);
    expect(screen.getByText("Yes").parentElement).toHaveAttribute("data-state", "yes");
    expect(screen.getByText("No").parentElement).toHaveAttribute("data-state", "no");
    expect(screen.getByText("Unknown").parentElement).toHaveAttribute("data-state", "unknown");
  });
});

describe("DomainVerification", () => {
  it("easiest first, copyable values, pending then failure then success, announced", async () => {
    let ok = false;
    const onVerify = vi.fn(async () => (ok ? { ok: true } : { ok: false, reason: "No TXT record found yet." }));
    const { container } = render(<DomainVerification domain="example.org" token="abc123" methods={["dns", "meta"]} onVerify={onVerify} />);
    expect(screen.getByRole("region", { name: /Verify you own example.org/ })).toBeInTheDocument();
    expect(screen.getByText("Easiest").closest("[data-method]")).toHaveAttribute("data-method", "dns");
    expect(screen.getByRole("textbox", { name: "Value" })).toHaveValue("site-verification=abc123");
    expect(screen.getByRole("button", { name: "Copy instructions" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Email them" }).getAttribute("href")).toContain("mailto:");
    expect(await axeViolations(container)).toEqual([]);

    await userEvent.click(screen.getByRole("button", { name: "Verify now" }));
    expect(onVerify).toHaveBeenCalledWith("dns");
    expect(await screen.findByText("No TXT record found yet.", { exact: false })).toBeInTheDocument();
    expect(container.querySelector("[data-slot=domain-verification]")).toHaveAttribute("data-status", "failed");

    ok = true;
    await userEvent.click(screen.getByRole("button", { name: "Check again" }));
    expect(await screen.findByText("example.org is verified")).toBeInTheDocument();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 80));
    });
    expect(document.querySelector("[data-kairos-announcer]")?.textContent).toBe("example.org is verified.");
  });

  it("sends the email link to the chosen mailbox", async () => {
    const onSendEmail = vi.fn();
    render(<DomainVerification domain="example.org" token="t" onSendEmail={onSendEmail} />);
    await userEvent.click(screen.getByRole("radio", { name: "webmaster@example.org" }));
    await userEvent.click(screen.getByRole("button", { name: "Send link" }));
    expect(onSendEmail).toHaveBeenCalledWith("webmaster@example.org");
    expect(await screen.findByText(/Sent to webmaster@example.org/)).toBeInTheDocument();
  });
});
