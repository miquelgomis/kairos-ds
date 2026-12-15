import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  AnnouncementBar,
  AnnouncementBarLink,
  AnnouncementBarTag,
  BackToTop,
  BlogCard,
  BlogCardBody,
  BlogCardCategory,
  BlogCardDate,
  BlogCardExcerpt,
  BlogCardMedia,
  BlogCardMeta,
  BlogCardReadingTime,
  BlogCardTitle,
  BlogList,
  BlogListItem,
  Button,
  CookieConsent,
  CtaSection,
  CtaSectionActions,
  CtaSectionContent,
  CtaSectionDescription,
  CtaSectionTitle,
  ErrorPage,
  ErrorPageActions,
  ErrorPageDetails,
  Faq,
  FaqHeader,
  FaqTitle,
  Feature,
  FeatureDescription,
  FeatureIndex,
  FeatureList,
  FeatureSection,
  FeatureSectionHeader,
  FeatureSectionTitle,
  FeatureTitle,
  Footer,
  FooterBottom,
  FooterBrand,
  FooterColumn,
  FooterColumns,
  FooterCopyright,
  FooterLegal,
  FooterLink,
  FooterMain,
  FooterSocial,
  FooterSocialLink,
  HamburgerIcon,
  Hero,
  HeroActions,
  HeroContent,
  HeroDescription,
  HeroEyebrow,
  HeroMedia,
  HeroTitle,
  LanguageSwitcher,
  LogoCloud,
  LogoCloudItem,
  LogoCloudList,
  LogoCloudTitle,
  MobileNav,
  MobileNavBody,
  MobileNavContent,
  MobileNavFooter,
  MobileNavLink,
  MobileNavSection,
  MobileNavTrigger,
  NewsletterForm,
  PricingComparison,
  PricingHeader,
  PricingPeriodToggle,
  PricingPlan,
  PricingPlanAction,
  PricingPlanFeature,
  PricingPlanFeatures,
  PricingPlanHeader,
  PricingPlanName,
  PricingPlans,
  PricingPrice,
  PricingTable,
  PricingTitle,
  SiteHeader,
  SiteHeaderActions,
  SiteHeaderBrand,
  SiteHeaderLink,
  SiteHeaderMenu,
  SiteHeaderMenuItem,
  SiteHeaderMobile,
  SiteHeaderNav,
  StatsSection,
  StatsSectionItem,
  StatsSectionLabel,
  StatsSectionList,
  StatsSectionSource,
  StatsSectionValue,
  TeamGrid,
  TeamMember,
  TeamMemberLinks,
  TeamMemberName,
  TeamMemberPhoto,
  TeamMemberRole,
  Testimonial,
  TestimonialAuthor,
  TestimonialCarousel,
  TestimonialQuote,
  faqJsonLd,
  pricingSavings,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

// jsdom lacks IntersectionObserver; Embla (TestimonialCarousel) needs it.
class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
globalThis.IntersectionObserver ??= IntersectionObserverStub as unknown as typeof IntersectionObserver;

function Menu({ closeKey, onOpenChange }: { closeKey?: string; onOpenChange?: (open: boolean) => void }) {
  return (
    <MobileNav closeKey={closeKey} onOpenChange={onOpenChange}>
      <MobileNavTrigger />
      <MobileNavContent brand={<span>Kairos</span>}>
        <MobileNavBody>
          <MobileNavSection title="Product" value="product">
            <MobileNavLink nested href="#agents">Agents</MobileNavLink>
            <MobileNavLink nested href="#site">Site kit</MobileNavLink>
          </MobileNavSection>
          <MobileNavLink href="#pricing" active>Pricing</MobileNavLink>
          <MobileNavLink href="#docs">Docs</MobileNavLink>
        </MobileNavBody>
        <MobileNavFooter>
          <Button>Start free</Button>
        </MobileNavFooter>
      </MobileNavContent>
    </MobileNav>
  );
}

describe("MobileNav", () => {
  it("opens from the hamburger with aria-expanded/aria-controls, traps focus and closes on Escape", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    const trigger = screen.getByRole("button", { name: "Menu" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    trigger.focus();
    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog", { name: "Menu" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger.getAttribute("aria-controls")).toBe(dialog.id);
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(within(dialog).getByRole("link", { name: "Pricing" })).toHaveAttribute("aria-current", "page");
    expect(within(dialog).getByRole("navigation", { name: "Main" })).toBeInTheDocument();

    // focus trap: tabbing many times never leaves the dialog
    for (let i = 0; i < 8; i++) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    expect(await axeViolations(document.body)).toEqual([]);

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("expands sections with the keyboard and closes when a link is followed", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    await user.click(screen.getByRole("button", { name: "Menu" }));
    const dialog = await screen.findByRole("dialog");
    const section = within(dialog).getByRole("button", { name: "Product" });
    expect(section).toHaveAttribute("aria-expanded", "false");
    section.focus();
    await user.keyboard(" ");
    expect(section).toHaveAttribute("aria-expanded", "true");
    await user.click(within(dialog).getByRole("link", { name: "Agents" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("closes when closeKey (the route) changes and via the close toggle", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Menu closeKey="/a" onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: "Menu" }));
    await screen.findByRole("dialog");
    rerender(<Menu closeKey="/b" onOpenChange={onOpenChange} />);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    await user.click(screen.getByRole("button", { name: "Menu" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Close menu" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("the hamburger icon reflects state", () => {
    const { container, rerender } = render(<HamburgerIcon />);
    expect(container.firstChild).toHaveAttribute("data-state", "closed");
    rerender(<HamburgerIcon open />);
    expect(container.firstChild).toHaveAttribute("data-state", "open");
  });
});

describe("SiteHeader", () => {
  function Header() {
    return (
      <SiteHeader hideOnScroll>
        <SiteHeaderBrand href="/">Kairos</SiteHeaderBrand>
        <SiteHeaderNav>
          <SiteHeaderMenu label="Product" columns={2}>
            <SiteHeaderMenuItem href="#agents" title="Agents" description="Tool calls and approvals" />
            <SiteHeaderMenuItem href="#site" title="Site kit" description="Headers and pricing" />
          </SiteHeaderMenu>
          <SiteHeaderLink href="#pricing" active>Pricing</SiteHeaderLink>
          <SiteHeaderLink href="#docs">Docs</SiteHeaderLink>
        </SiteHeaderNav>
        <SiteHeaderActions desktopOnly>
          <Button size="sm">Start free</Button>
        </SiteHeaderActions>
        <SiteHeaderMobile>
          <Menu />
        </SiteHeaderMobile>
      </SiteHeader>
    );
  }

  it("is a banner with a labelled main navigation, marks the current page and is axe-clean", async () => {
    const { container } = render(<Header />);
    const banner = screen.getByRole("banner");
    expect(banner).toHaveAttribute("data-state", "visible");
    const nav = within(banner).getAllByRole("navigation", { name: "Main" })[0]!;
    expect(within(nav).getByRole("link", { name: "Pricing" })).toHaveAttribute("aria-current", "page");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("opens a dropdown with the keyboard and closes it on Escape", async () => {
    const user = userEvent.setup();
    render(<Header />);
    const trigger = screen.getByRole("button", { name: "Product" });
    trigger.focus();
    await user.keyboard("{Enter}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(await screen.findByRole("link", { name: /Agents/ })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("hides on scroll down and reveals when focused", async () => {
    render(<Header />);
    const banner = screen.getByRole("banner");
    const raf = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 0;
    });
    act(() => {
      Object.defineProperty(window, "scrollY", { value: 400, configurable: true });
      window.dispatchEvent(new Event("scroll"));
    });
    expect(banner).toHaveAttribute("data-state", "hidden");
    expect(banner).toHaveAttribute("data-scrolled");
    act(() => screen.getByRole("link", { name: "Kairos" }).focus());
    expect(banner).toHaveAttribute("data-state", "visible");
    act(() => {
      Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
      window.dispatchEvent(new Event("scroll"));
    });
    raf.mockRestore();
  });
});

describe("Footer", () => {
  it("names each column landmark and is axe-clean", async () => {
    const { container } = render(
      <Footer>
        <FooterMain>
          <FooterBrand><p>Kairos</p></FooterBrand>
          <FooterColumns>
            <FooterColumn title="Product">
              <FooterLink href="#pricing">Pricing</FooterLink>
            </FooterColumn>
            <FooterColumn title="Company">
              <FooterLink href="#about" active>About</FooterLink>
            </FooterColumn>
          </FooterColumns>
        </FooterMain>
        <FooterBottom>
          <FooterLegal>
            <FooterCopyright>© 2026 Kairos</FooterCopyright>
            <a href="#privacy">Privacy</a>
          </FooterLegal>
          <FooterSocial>
            <FooterSocialLink href="#gh" aria-label="Kairos on GitHub">G</FooterSocialLink>
          </FooterSocial>
        </FooterBottom>
      </Footer>,
    );
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Product" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Legal" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Hero, FeatureSection, CTA, LogoCloud, Stats, Team", () => {
  it("render accessible marketing sections", async () => {
    const { container } = render(
      <main>
        <Hero variant="media">
          <HeroContent>
            <HeroEyebrow asChild><a href="#new">Version 2</a></HeroEyebrow>
            <HeroTitle>Interfaces for the moment that matters</HeroTitle>
            <HeroDescription>Calm machine time.</HeroDescription>
            <HeroActions><Button>Start</Button></HeroActions>
          </HeroContent>
          <HeroMedia><img src="data:," alt="" /></HeroMedia>
        </Hero>
        <FeatureSection aria-labelledby="f">
          <FeatureSectionHeader><FeatureSectionTitle id="f">Features</FeatureSectionTitle></FeatureSectionHeader>
          <FeatureList layout="list">
            <Feature><FeatureIndex>01</FeatureIndex><FeatureTitle>Approvals</FeatureTitle><FeatureDescription>Stop first.</FeatureDescription></Feature>
          </FeatureList>
        </FeatureSection>
        <LogoCloud>
          <LogoCloudTitle>Trusted by</LogoCloudTitle>
          <LogoCloudList><LogoCloudItem href="#n"><img src="data:," alt="Northwind" /></LogoCloudItem></LogoCloudList>
        </LogoCloud>
        <StatsSection>
          <StatsSectionList>
            <StatsSectionItem>
              <StatsSectionLabel>Teams</StatsSectionLabel>
              <StatsSectionValue>4,200</StatsSectionValue>
              <StatsSectionSource>Dec 2026</StatsSectionSource>
            </StatsSectionItem>
          </StatsSectionList>
        </StatsSection>
        <TeamGrid>
          <TeamMember>
            <TeamMemberPhoto name="Ana López" />
            <TeamMemberName>Ana López</TeamMemberName>
            <TeamMemberRole>Design</TeamMemberRole>
            <TeamMemberLinks><a href="#in" aria-label="Ana López on LinkedIn">in</a></TeamMemberLinks>
          </TeamMember>
        </TeamGrid>
        <CtaSection variant="inverted">
          <CtaSectionContent><CtaSectionTitle>Start</CtaSectionTitle><CtaSectionDescription>Free.</CtaSectionDescription></CtaSectionContent>
          <CtaSectionActions><Button variant="secondary">Go</Button></CtaSectionActions>
        </CtaSection>
      </main>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Interfaces");
    expect(screen.getByRole("term")).toHaveTextContent("Teams");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("PricingTable", () => {
  it("switches period with arrow keys, shows yearly per-month prices and is axe-clean", async () => {
    const user = userEvent.setup();
    const onPeriodChange = vi.fn();
    const { container } = render(
      <PricingTable currency="EUR" locale="en" onPeriodChange={onPeriodChange}>
        <PricingHeader>
          <PricingTitle>Pricing</PricingTitle>
          <PricingPeriodToggle savings={`Save ${pricingSavings(20, 192)}%`} />
        </PricingHeader>
        <PricingPlans>
          <PricingPlan highlighted>
            <PricingPlanHeader><PricingPlanName>Team</PricingPlanName></PricingPlanHeader>
            <PricingPrice monthly={20} yearly={192} />
            <PricingPlanAction><Button>Start</Button></PricingPlanAction>
            <PricingPlanFeatures>
              <PricingPlanFeature>Runs</PricingPlanFeature>
              <PricingPlanFeature included={false}>SSO</PricingPlanFeature>
            </PricingPlanFeatures>
          </PricingPlan>
        </PricingPlans>
        <PricingComparison plans={["Free", "Team"]} highlight={1} sections={[{ title: "Core", rows: [{ label: "SSO", values: [false, true] }, { label: "Storage", values: ["1 GB", "100 GB"] }] }]} />
      </PricingTable>,
    );
    expect(pricingSavings(20, 192)).toBe(20);
    expect(screen.getByText("€20")).toBeInTheDocument();
    const monthly = screen.getByRole("radio", { name: "Monthly" });
    expect(monthly).toHaveAttribute("aria-checked", "true");
    monthly.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: /Yearly/ })).toHaveFocus();
    // Radix checks on arrow-focus via a document keydown flag jsdom does not replay; Space is equivalent.
    await user.keyboard(" ");
    expect(onPeriodChange).toHaveBeenCalledWith("yearly");
    expect(screen.getByRole("radio", { name: /Yearly/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("€16")).toBeInTheDocument();
    expect(screen.getByText(/Billed yearly at €192/)).toBeInTheDocument();
    expect(screen.getByText("(not included)", { exact: false })).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "SSO" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Testimonial", () => {
  it("renders a figure and a keyboard-driven carousel", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TestimonialCarousel>
        <Testimonial>
          <TestimonialQuote>Calm.</TestimonialQuote>
          <TestimonialAuthor name="Ana López" jobTitle="Support lead" />
        </Testimonial>
        <Testimonial>
          <TestimonialQuote>Clear.</TestimonialQuote>
          <TestimonialAuthor name="Ben Ode" />
        </Testimonial>
      </TestimonialCarousel>,
    );
    expect(screen.getByRole("region", { name: "Testimonials" })).toBeInTheDocument();
    expect(screen.getAllByRole("figure")).toHaveLength(2);
    await user.tab();
    expect(screen.getByRole("button", { name: "Previous slide" })).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Faq", () => {
  it("opens answers with the keyboard, emits JSON-LD and is axe-clean", async () => {
    const user = userEvent.setup();
    const items = [
      { question: "Can I cancel any time?", answer: "Yes. Your plan runs to the end of the period." },
      { question: "Is there a free plan?", answer: <p>Yes, for small teams.</p>, answerText: "Yes, for small teams." },
    ];
    const { container } = render(
      <Faq items={items} structuredData>
        <FaqHeader><FaqTitle>Questions</FaqTitle></FaqHeader>
      </Faq>,
    );
    const first = screen.getByRole("button", { name: "Can I cancel any time?" });
    first.focus();
    await user.keyboard("{ArrowDown}");
    const second = screen.getByRole("button", { name: "Is there a free plan?" });
    expect(second).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(second).toHaveAttribute("aria-expanded", "true");
    const script = container.querySelector("script[type='application/ld+json']");
    const data = JSON.parse(script!.textContent!);
    expect(data["@type"]).toBe("FAQPage");
    expect(data.mainEntity).toHaveLength(2);
    expect(faqJsonLd([{ question: "x", answer: <b /> }]).mainEntity).toHaveLength(0);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("NewsletterForm", () => {
  it("validates, submits with Enter, reports failures and confirms success", async () => {
    const user = userEvent.setup();
    const onSubscribe = vi.fn().mockRejectedValueOnce(new Error("Our list is full.")).mockResolvedValueOnce(undefined);
    const { container } = render(<NewsletterForm onSubscribe={onSubscribe} consent="One email a month." />);
    const field = screen.getByRole("textbox", { name: "Email" });
    expect(await axeViolations(container)).toEqual([]);

    await user.type(field, "nope{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent(/full email address/);
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(onSubscribe).not.toHaveBeenCalled();

    await user.clear(field);
    await user.type(field, "ana@example.com{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("Our list is full.");
    expect(field).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(await screen.findByRole("status")).toHaveTextContent(/Check your inbox/);
    expect(onSubscribe).toHaveBeenLastCalledWith("ana@example.com");
  });

  it("requires explicit consent when asked", async () => {
    const user = userEvent.setup();
    const onSubscribe = vi.fn();
    render(<NewsletterForm onSubscribe={onSubscribe} requireConsent consent="I agree to receive emails." />);
    await user.type(screen.getByRole("textbox", { name: "Email" }), "ana@example.com{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent(/agree/);
    const box = screen.getByRole("checkbox", { name: "I agree to receive emails." });
    box.focus();
    await user.keyboard(" ");
    await user.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(onSubscribe).toHaveBeenCalledWith("ana@example.com");
  });
});

describe("Blog", () => {
  it("gives one link per card and is axe-clean", async () => {
    const { container } = render(
      <BlogList layout="featured">
        {[1, 2].map((n) => (
          <BlogListItem key={n}>
            <BlogCard>
              <BlogCardMedia><img src="data:," alt="" /></BlogCardMedia>
              <BlogCardBody>
                <BlogCardMeta>
                  <BlogCardCategory>Engineering</BlogCardCategory>
                  <BlogCardDate date="2026-12-01" locale="en" />
                  <BlogCardReadingTime minutes={6} />
                </BlogCardMeta>
                <BlogCardTitle href={`#post-${n}`}>Post {n}</BlogCardTitle>
                <BlogCardExcerpt>Excerpt.</BlogCardExcerpt>
              </BlogCardBody>
            </BlogCard>
          </BlogListItem>
        ))}
      </BlogList>,
    );
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(container.querySelector("time")).toHaveAttribute("datetime", "2026-12-01T00:00:00.000Z");
    expect(screen.getAllByText("6 min read")).toHaveLength(2);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("CookieConsent", () => {
  const categories = [
    { id: "necessary", label: "Necessary", required: true },
    { id: "analytics", label: "Analytics", description: "Anonymous usage." },
  ];

  it("gives Reject the same weight as Accept and rejects everything optional", async () => {
    const user = userEvent.setup();
    const onDecision = vi.fn();
    const { container } = render(<CookieConsent position="inline" categories={categories} onDecision={onDecision} />);
    const region = screen.getByRole("region", { name: "Cookies on this site" });
    const reject = within(region).getByRole("button", { name: "Reject all" });
    const accept = within(region).getByRole("button", { name: "Accept all" });
    expect(reject.className).toBe(accept.className);
    expect(await axeViolations(container)).toEqual([]);
    reject.focus();
    await user.keyboard("{Enter}");
    expect(onDecision).toHaveBeenCalledWith({ necessary: true, analytics: false }, "reject-all");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("customises per category with the keyboard and remembers the decision", async () => {
    const user = userEvent.setup();
    localStorage.clear();
    const onDecision = vi.fn();
    const { unmount } = render(<CookieConsent position="inline" storageKey="consent" categories={categories} onDecision={onDecision} />);
    await user.click(await screen.findByRole("button", { name: "Customise" }));
    const analytics = screen.getByRole("switch", { name: "Analytics" });
    expect(analytics).toHaveFocus();
    expect(analytics).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("switch", { name: "Necessary" })).toBeDisabled();
    await user.keyboard(" ");
    await user.click(screen.getByRole("button", { name: "Save choices" }));
    expect(onDecision).toHaveBeenCalledWith({ necessary: true, analytics: true }, "custom");
    unmount();
    render(<CookieConsent position="inline" storageKey="consent" categories={categories} />);
    await act(async () => {});
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});

describe("AnnouncementBar", () => {
  it("dismisses with the keyboard and remembers it", async () => {
    const user = userEvent.setup();
    localStorage.clear();
    const onDismiss = vi.fn();
    const { container, unmount } = render(
      <AnnouncementBar dismissible storageKey="launch" onDismiss={onDismiss}>
        <AnnouncementBarTag>New</AnnouncementBarTag>
        <span>Version 2 is out.</span>
        <AnnouncementBarLink href="#changelog">Read the changelog</AnnouncementBarLink>
      </AnnouncementBar>,
    );
    expect(await axeViolations(container)).toEqual([]);
    screen.getByRole("button", { name: "Dismiss announcement" }).focus();
    await user.keyboard("{Enter}");
    expect(onDismiss).toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "Announcement" })).not.toBeInTheDocument();
    unmount();
    render(<AnnouncementBar storageKey="launch">Again</AnnouncementBar>);
    await act(async () => {});
    expect(screen.queryByText("Again")).not.toBeInTheDocument();
  });
});

describe("ErrorPage", () => {
  it("fills default copy for known codes and is axe-clean", async () => {
    const { container, rerender } = render(<ErrorPage code={404} />);
    expect(screen.getByRole("main")).toHaveAttribute("data-code", "404");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("This page does not exist");
    expect(await axeViolations(container)).toEqual([]);
    rerender(
      <ErrorPage code={500}>
        <h1>Something went wrong on our side</h1>
        <ErrorPageActions><Button>Try again</Button></ErrorPageActions>
        <ErrorPageDetails><dt>Reference</dt><dd>req_123</dd></ErrorPageDetails>
      </ErrorPage>,
    );
    expect(screen.getByText("req_123")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("LanguageSwitcher", () => {
  const languages = [
    { code: "en", label: "English" },
    { code: "es", label: "Español", hint: "Spanish" },
    { code: "de", label: "Deutsch", hint: "German" },
  ];

  it("chooses a language from the menu with the keyboard", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(<LanguageSwitcher languages={languages} defaultValue="en" onValueChange={onValueChange} />);
    const trigger = screen.getByRole("button", { name: "EN, Language: English" });
    expect(await axeViolations(container)).toEqual([]);
    trigger.focus();
    await user.keyboard("{Enter}");
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByRole("menuitemradio", { name: /English/ })).toHaveAttribute("aria-checked", "true");
    expect(within(menu).getByText("Español")).toHaveAttribute("lang", "es");
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /^[A-Z]{2}, Language: / })).toBeInTheDocument();
  });

  it("renders the list variant as navigation with lang and hreflang", async () => {
    const { container } = render(
      <LanguageSwitcher variant="list" value="es" languages={languages.map((l) => ({ ...l, href: `/${l.code}` }))} />,
    );
    const nav = screen.getByRole("navigation", { name: "Language" });
    const es = within(nav).getByRole("link", { name: "Español" });
    expect(es).toHaveAttribute("hreflang", "es");
    expect(es).toHaveAttribute("lang", "es");
    expect(es).toHaveAttribute("aria-current", "true");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("BackToTop", () => {
  it("stays inert until scrolled, then scrolls up and moves focus to main", async () => {
    const user = userEvent.setup();
    const raf = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 0;
    });
    const scrollTo = vi.fn();
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
    const { container } = render(
      <>
        <main>Content</main>
        <BackToTop threshold={100} />
      </>,
    );
    const button = container.querySelector("[data-slot=back-to-top]") as HTMLButtonElement;
    expect(button).toHaveAttribute("data-state", "hidden");
    expect(button).toHaveAttribute("inert");
    act(() => {
      Object.defineProperty(window, "scrollY", { value: 500, configurable: true });
      window.dispatchEvent(new Event("scroll"));
    });
    expect(button).toHaveAttribute("data-state", "visible");
    expect(button).not.toHaveAttribute("inert");
    expect(await axeViolations(container)).toEqual([]);
    button.focus();
    await user.keyboard("{Enter}");
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    expect(screen.getByRole("main")).toHaveFocus();
    raf.mockRestore();
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });
});
