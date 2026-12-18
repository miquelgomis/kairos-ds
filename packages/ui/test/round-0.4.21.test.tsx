import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EmailButton, EmailLayout, EmailLink, EmailText, renderEmail } from "../src/areas/email.ts";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "../src/components/breadcrumb.tsx";
import { Field, FieldLabel } from "../src/components/field.tsx";
import { HoneypotField } from "../src/components/honeypot-field.tsx";
import { Hero, HeroTitle } from "../src/components/hero.tsx";
import { PricingPlan, PricingPlans, PricingPrice, PricingTable } from "../src/components/pricing-table.tsx";
import { Progress } from "../src/components/progress.tsx";
import { ProfileCompleteness } from "../src/components/profile-completeness.tsx";
import { SiteHeader, SiteHeaderBrand } from "../src/components/site-header.tsx";
import { initialsOf, monogramOf } from "../src/lib/initials.ts";
import * as root from "../src/index.ts";
import { axeViolations } from "./axe.ts";

vi.mock("@kairos-ds/ui", async () => ({
  ...(await import("../src/areas/email.ts")),
  ...(await import("../src/lib/format.ts")),
}));

// Feedback from ToolsInstead (0.4.20): the fixes in 0.4.21, happy paths and awkward ones.

const email = (body: React.ReactNode) => renderEmail(<EmailLayout subject="s">{body}</EmailLayout>);

describe("EmailText with mixed children", () => {
  it("bolds across interpolated strings and numbers", async () => {
    const name = "Runpic";
    const { html } = await email(<EmailText>Put **{name}** in front of **{3}** assistants</EmailText>);
    expect(html).toMatch(/<strong[^>]*>Runpic<\/strong>/);
    expect(html).toMatch(/<strong[^>]*>3<\/strong>/);
    expect(html).not.toContain("**");
  });

  it("keeps elements in place and still parses the text around them", async () => {
    const { html } = await email(
      <EmailText>
        Read **the guide** at <EmailLink href="https://a.example/x">our site</EmailLink> or https://b.example/y.
      </EmailText>,
    );
    expect(html).toMatch(/<strong[^>]*>the guide<\/strong>/);
    expect(html).toContain(">our site</a>");
    expect(html).toContain('href="https://b.example/y"');
  });

  it("leaves an unmatched marker alone and survives empty, null and false children", async () => {
    const { html } = await email(
      <EmailText>
        {"5 ** 2"}
        {null}
        {false}
        {""}
      </EmailText>,
    );
    expect(html).toContain("5 ** 2");
  });

  it("gives no duplicate-key warning with several text runs", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await email(
      <EmailText>
        **a** <EmailLink href="https://a.example">x</EmailLink> **b** https://c.example <EmailLink href="https://d.example">y</EmailLink> **c**
      </EmailText>,
    );
    expect(spy.mock.calls.flat().join(" ")).not.toMatch(/same key/);
    spy.mockRestore();
  });
});

describe("EmailButton fallback", () => {
  // renderEmail strips data-k: the fallback is the only paragraph made of a label and one link.
  const fallbackOf = (html: string) => {
    const m = html.match(/<p[^>]*>([^<]*)<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a><\/p>/);
    return m ? `${m[1]} ${m[2]} ${m[3]}` : null;
  };

  it("true uses the default label", async () => {
    const { html } = await email(<EmailButton href="https://a.example/go" fallback>Go</EmailButton>);
    expect(fallbackOf(html)).toContain("Button not working? Paste this link:");
  });

  it("fallbackLabel sets the label and turns it on", async () => {
    const { html } = await email(<EmailButton href="https://a.example/go" fallbackLabel="Or open:">Go</EmailButton>);
    expect(fallbackOf(html)).toContain("Or open:");
  });

  it("a URL passed as fallback is read as 'on', not printed twice", async () => {
    const { html } = await email(<EmailButton href="https://a.example/go" fallback="https://a.example/go">Go</EmailButton>);
    const p = fallbackOf(html)!;
    expect(p).toContain("Button not working? Paste this link:");
    expect(p.match(/https:\/\/a\.example\/go/g)).toHaveLength(2); // href attribute and link text, once each
  });

  it("a string label keeps working (0.4.20 API)", async () => {
    const { html } = await email(<EmailButton href="https://a.example/go" fallback="Trouble? Use:">Go</EmailButton>);
    expect(fallbackOf(html)).toContain("Trouble? Use:");
  });

  it("off by default, for blank strings, false, and an unsafe href", async () => {
    for (const el of [
      <EmailButton key="a" href="https://a.example/go">Go</EmailButton>,
      <EmailButton key="b" href="https://a.example/go" fallback="   ">Go</EmailButton>,
      <EmailButton key="c" href="https://a.example/go" fallback={false}>Go</EmailButton>,
      <EmailButton key="d" href="javascript:alert(1)" fallback>Go</EmailButton>,
    ]) {
      const { html } = await email(el);
      expect(fallbackOf(html)).toBeNull();
    }
  });
});

describe("ProfileCompleteness done actions", () => {
  const items = [
    { id: "logo", label: "Logo", done: true, href: "/edit#logo", doneActionLabel: "Edit" },
    { id: "desc", label: "Description", done: true, href: "/edit#desc" },
    { id: "plans", label: "Plans", done: false, href: "/edit#plans", actionLabel: "Add plans" },
  ];

  it("a done item with doneActionLabel keeps a quiet link, named for screen readers, not struck through", async () => {
    const { container } = render(<ProfileCompleteness items={items} />);
    const edit = screen.getByRole("link", { name: "Edit: Logo" });
    expect(edit.getAttribute("href")).toBe("/edit#logo");
    const logo = container.querySelector('[data-slot=profile-completeness-item][data-state=done]')!;
    expect(logo.querySelector(".line-through")).toBeNull();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("a done item without it stays struck through with no action", () => {
    render(<ProfileCompleteness items={items} />);
    expect(screen.queryByRole("link", { name: /Description/ })).toBeNull();
    expect(screen.getByText("Description").className).toContain("line-through");
  });

  it("pending items keep their action", () => {
    render(<ProfileCompleteness items={items} />);
    expect(screen.getByRole("link", { name: "Add plans" }).getAttribute("href")).toBe("/edit#plans");
  });

  it("doneActionLabel with nowhere to go, a blank label or an unsafe href shows nothing", () => {
    render(
      <ProfileCompleteness
        items={[
          { id: "a", label: "A", done: true, doneActionLabel: "Edit" },
          { id: "b", label: "B", done: true, href: "/b", doneActionLabel: "  " },
          { id: "c", label: "C", done: true, href: "javascript:alert(1)", doneActionLabel: "Edit" },
        ]}
      />,
    );
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("onClick works on a done item, and a ReactNode label renders", async () => {
    const onClick = vi.fn();
    render(<ProfileCompleteness items={[{ id: "a", label: <span data-testid="rich">Logo <em>(SVG)</em></span>, done: true, onClick, doneActionLabel: "View" }]} />);
    expect(screen.getByTestId("rich")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "View" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("Breadcrumb tone", () => {
  const crumbs = (tone?: "default" | "inverse") => (
    <Breadcrumb tone={tone}>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/">Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Here</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );

  it("defaults to the page colours", () => {
    const { container } = render(crumbs());
    expect(container.querySelector("nav")!.getAttribute("data-tone")).toBe("default");
  });

  it("inverse switches every part to ink-foreground", () => {
    const { container } = render(crumbs("inverse"));
    expect(container.querySelector("nav")!.getAttribute("data-tone")).toBe("inverse");
    for (const slot of ["breadcrumb-list", "breadcrumb-link", "breadcrumb-page", "breadcrumb-separator"]) {
      expect(container.querySelector(`[data-slot=${slot}]`)!.className).toMatch(/group-data-\[tone=inverse\]\/breadcrumb:(hover:)?text-ink-foreground/);
    }
  });
});

describe("PricingPrice once", () => {
  const price = (el: React.ReactNode, period?: "monthly" | "yearly") => render(<PricingTable currency="USD" locale="en-US" period={period}>{el}</PricingTable>).container;

  it("shows the amount with no period and 'One-time payment' beneath", () => {
    const c = price(<PricingPrice once={9} />);
    expect(c.textContent).toContain("$9");
    expect(c.textContent).toContain("One-time payment");
    expect(c.textContent).not.toContain("/ month");
    expect(c.querySelector("[data-slot=pricing-price]")!.getAttribute("data-period")).toBe("once");
  });

  it("ignores the yearly switch and wins over monthly", () => {
    const c = price(<PricingPrice once={45} monthly={20} yearly={192} />, "yearly");
    expect(c.textContent).toContain("$45");
    expect(c.textContent).not.toMatch(/Billed|month/);
  });

  it("custom still wins; an explicit unit and note are kept", () => {
    expect(price(<PricingPrice once={9} custom="Talk to us" />).textContent).toContain("Talk to us");
    const c = price(<PricingPrice once={9} unit="/ tool" note="Paid once, kept forever" />);
    expect(c.textContent).toContain("/ tool");
    expect(c.textContent).toContain("Paid once, kept forever");
  });

  it("a broken amount prints a dash, with no unit or note", () => {
    for (const once of [Number.NaN, -1, Number.POSITIVE_INFINITY]) {
      const c = price(<PricingPrice once={once} />);
      expect(c.textContent).toContain("—");
      expect(c.textContent).not.toContain("One-time payment");
    }
  });

  it("no amount at all prints a dash instead of crashing", () => {
    expect(price(<PricingPrice />).textContent).toContain("—");
  });

  it("monthly still works as before", () => {
    const c = price(<PricingPrice monthly={0} />);
    expect(c.textContent).toContain("$0");
    expect(c.textContent).toContain("Free forever");
  });
});

describe("PricingTable bare and PricingPlans carousel", () => {
  it("bare drops the section and grid padding", () => {
    const { container } = render(<PricingTable bare>x</PricingTable>);
    const section = container.querySelector("[data-slot=pricing-table]")!;
    expect(section.className).not.toMatch(/py-16/);
    expect(section.firstElementChild!.className).not.toMatch(/px-5/);
    expect(section.hasAttribute("data-bare")).toBe(true);
  });

  it("the default keeps its padding", () => {
    const { container } = render(<PricingTable>x</PricingTable>);
    expect(container.querySelector("[data-slot=pricing-table]")!.className).toMatch(/py-16/);
  });

  it("carousel is one snapping row with room for the sticker, and still a valid list", async () => {
    const { container } = render(
      <PricingTable>
        <PricingPlans layout="carousel" aria-label="Plans">
          <PricingPlan>A</PricingPlan>
          <PricingPlan highlighted>B</PricingPlan>
        </PricingPlans>
      </PricingTable>,
    );
    const ul = container.querySelector("[data-slot=pricing-plans]")!;
    expect(ul.getAttribute("data-layout")).toBe("carousel");
    expect(ul.className).toMatch(/overflow-x-auto/);
    expect(ul.className).toMatch(/snap-x/);
    expect(ul.className).toMatch(/pt-4/);
    expect(ul.querySelectorAll(":scope > li")).toHaveLength(2);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("initialsOf / monogramOf", () => {
  it("are exported from the root by the pure module, not the client avatar", () => {
    expect(root.initialsOf).toBe(initialsOf);
    expect(root.monogramOf).toBe(monogramOf);
  });

  it("handle the usual names", () => {
    expect(initialsOf("Ana María López")).toBe("AL");
    expect(monogramOf("Northwind Cloud")).toBe("NC");
    expect(monogramOf("fieldkit")).toBe("F");
    expect(monogramOf("Northwind Cloud", 1)).toBe("N");
  });

  it("never split an emoji, an astral letter or a decomposed accent", () => {
    expect(initialsOf("😀 Smile")).toBe("😀S");
    expect(initialsOf("𝒜lpha 𝒵eta")).toBe("𝒜𝒵");
    expect(initialsOf("A\u0301ngel Ruiz")).toBe("A\u0301R");
    expect(monogramOf("😀", 1)).toBe("😀");
  });

  it("survive empty, blank, punctuation-only and nullish input", () => {
    expect(initialsOf("")).toBe("");
    expect(initialsOf("   ")).toBe("");
    expect(initialsOf(null)).toBe("");
    expect(monogramOf(undefined)).toBe("");
    expect(monogramOf("!!!")).toBe("!");
    expect(monogramOf("C++ / Rust")).toBe("CR");
  });
});

describe("HoneypotField", () => {
  it("is out of reach of people and assistive tech", async () => {
    const { container } = render(
      <form aria-label="Sign in">
        <HoneypotField />
        <label>
          Email <input name="email" />
        </label>
      </form>,
    );
    const wrap = container.querySelector("[data-slot=honeypot-field]")!;
    const input = wrap.querySelector("input")!;
    expect(wrap.getAttribute("aria-hidden")).toBe("true");
    expect(input.tabIndex).toBe(-1);
    expect(input.getAttribute("autocomplete")).toBe("off");
    expect(input.name).toBe("website");
    await userEvent.tab();
    expect(document.activeElement).not.toBe(input);
    expect(screen.queryByRole("textbox", { name: /website/i })).toBeNull();
  });

  it("takes another name and label", () => {
    const { container } = render(<HoneypotField name="company" label="Company" />);
    expect(container.querySelector("input")!.name).toBe("company");
    expect(container.textContent).toContain("Company");
  });
});

describe("SiteHeaderBrand svg sizing", () => {
  it("sizes a bare svg like an img (h-7 w-auto) and lets size-*/h-* classes win", () => {
    const { container } = render(
      <SiteHeader>
        <SiteHeaderBrand href="/">
          <svg viewBox="0 0 120 28" aria-hidden="true" />
          Name
        </SiteHeaderBrand>
      </SiteHeader>,
    );
    const brand = container.querySelector("[data-slot=site-header-brand]")!;
    expect(brand.className).toContain("[&_svg:not([class*='size-']):not([class*='h-'])]:h-7");
    expect(brand.className).toContain("[&_svg:not([class*='size-']):not([class*='w-'])]:w-auto");
    expect(brand.className).not.toMatch(/\[&_svg:not\(\[class\*='size-'\]\)\]:size-7/);
  });
});

describe("Field alignment", () => {
  it("packs its rows at the top, so a taller neighbour never stretches the control", () => {
    const { container } = render(
      <Field>
        <FieldLabel>Category</FieldLabel>
        <input />
      </Field>,
    );
    expect(container.querySelector("[data-slot=field]")!.className).toContain("content-start");
  });
});

describe("HeroTitle mark", () => {
  it("trims the highlight to the letters and opens the lines where text-box is unsupported", () => {
    const { container } = render(
      <Hero>
        <HeroTitle>
          Find what to use <mark>instead</mark>
        </HeroTitle>
      </Hero>,
    );
    const title = container.querySelector("[data-slot=hero-title]")!;
    expect(title.className).toContain("[&_mark]:[text-box:trim-both_cap_alphabetic]");
    expect(title.className).toContain("not-supports-[text-box:trim-both_cap_alphabetic]:has-[mark]:leading-[1.25]");
  });

  it("lets an open search box's suggestions out of the hero", () => {
    const { container } = render(<Hero>x</Hero>);
    const hero = container.firstElementChild!;
    expect(hero.className).toContain("overflow-hidden");
    expect(hero.className).toContain("has-[[data-slot=search-autocomplete-popup][data-state=open]]:overflow-y-visible");
    expect(hero.className).toContain("has-[[data-slot=search-autocomplete-popup][data-state=open]]:z-20");
  });
});

describe("Progress tone", () => {
  const bar = (el: React.ReactNode) => render(el).container.querySelector("[data-slot=progress-indicator]")!.className;

  it("default stays ink and turns green when complete", () => {
    expect(bar(<Progress value={40} />)).toContain("bg-foreground");
    expect(bar(<Progress value={40} />)).toContain("data-[state=complete]:bg-success");
  });

  it("each tone paints its colour, complete or not", () => {
    expect(bar(<Progress value={30} tone="critical" />)).toMatch(/color-mix\(in_oklab,var\(--color-destructive\)/);
    expect(bar(<Progress value={60} tone="destructive" />)).toContain("bg-destructive");
    expect(bar(<Progress value={80} tone="warning" />)).toContain("bg-warning");
    expect(bar(<Progress value={100} tone="warning" />)).not.toContain("bg-success");
    expect(bar(<Progress value={99} tone="success" />)).toContain("bg-success");
  });

  it("an unknown tone falls back to default, and indeterminate keeps a colour", () => {
    // @ts-expect-error: a tone from untyped data
    expect(bar(<Progress value={10} tone="pink" />)).toContain("bg-foreground");
    expect(bar(<Progress value={null} tone="warning" />)).toContain("bg-warning");
  });

  it("the tone is exposed and the value still printed (colour is never the only cue)", async () => {
    const { container } = render(<Progress value={42} tone="destructive" label="AI-readiness" />);
    expect(container.querySelector("[data-slot=progress]")!.getAttribute("data-tone")).toBe("destructive");
    expect(container.textContent).toContain("42%");
    expect(await axeViolations(container)).toEqual([]);
  });
});
