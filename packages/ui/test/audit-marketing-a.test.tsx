// Audit 20 · Marketing 0.4.17: unsafe URLs from CMS data (MEDIA 1), invalid dates and prices (MEDIA 2).
import { render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";
import {
  AnnouncementBar,
  AnnouncementBarLink,
  BlogCard,
  BlogCardAuthor,
  BlogCardDate,
  BlogCardTitle,
  FooterLink,
  FooterSocialLink,
  LogoCloud,
  LogoCloudItem,
  PricingPlan,
  PricingPlans,
  PricingPrice,
  PricingTable,
  TeamMemberPhoto,
  TestimonialAuthor,
  pricingSavings,
} from "../src/index.ts";

const unsafe = ["javascript:alert(1)", "data:text/html,<script>alert(1)</script>", "vbscript:x"];

describe("MEDIA 1: links and images from data drop unsafe URLs", () => {
  it.each(unsafe)("AnnouncementBarLink, BlogCardTitle, FooterLink, FooterSocialLink and LogoCloudItem drop %s", (url) => {
    const { container } = render(
      <div>
        <AnnouncementBar>
          News <AnnouncementBarLink href={url}>Read</AnnouncementBarLink>
        </AnnouncementBar>
        <BlogCard>
          <BlogCardTitle href={url}>Post</BlogCardTitle>
        </BlogCard>
        <ul>
          <FooterLink href={url}>Legal</FooterLink>
        </ul>
        <FooterSocialLink href={url} aria-label="Social" />
        <LogoCloud>
          <LogoCloudItem href={url}>Acme</LogoCloudItem>
        </LogoCloud>
      </div>,
    );
    for (const a of container.querySelectorAll("a")) expect(a.getAttribute("href")).toBeNull();
    expect(screen.getByText("Post").closest("a")).toBeNull();
    expect(screen.getByText("Acme").closest("a")).toBeNull();
  });

  it("safe links keep their href", () => {
    render(
      <div>
        <AnnouncementBarLink href="/news">Read</AnnouncementBarLink>
        <ul>
          <FooterLink href="https://example.com/legal">Legal</FooterLink>
        </ul>
        <LogoCloudItem href="/customers/acme">Acme</LogoCloudItem>
      </div>,
    );
    expect(screen.getByText("Read").closest("a")).toHaveAttribute("href", "/news");
    expect(screen.getByText("Legal").closest("a")).toHaveAttribute("href", "https://example.com/legal");
    expect(screen.getByText("Acme").closest("a")).toHaveAttribute("href", "/customers/acme");
  });

  it.each(["javascript:alert(1)", "data:text/html,<b>x</b>"])("TeamMemberPhoto, BlogCardAuthor and TestimonialAuthor drop src %s", (src) => {
    const { container } = render(
      <div>
        <TeamMemberPhoto src={src} name="Ada Lovelace" />
        <BlogCardAuthor name="Ada" avatarSrc={src} />
        <figure>
          <TestimonialAuthor name="Grace Hopper" avatarSrc={src} />
        </figure>
      </div>,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("AL")).toBeInTheDocument();
  });

  it("TeamMemberPhoto keeps an https photo", () => {
    const { container } = render(<TeamMemberPhoto src="https://example.com/ada.jpg" name="Ada Lovelace" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "https://example.com/ada.jpg");
  });
});

describe("MEDIA 2: invalid dates and prices never throw or print NaN", () => {
  it("BlogCardDate with an unparseable date renders nothing", () => {
    const { container } = render(<BlogCardDate date="not-a-date" />);
    expect(container.querySelector("time")).toBeNull();
  });

  it("PricingTable with a currency Intl refuses shows the number and the code", () => {
    render(
      <PricingTable currency="EURO">
        <PricingPlans>
          <PricingPlan>
            <PricingPrice monthly={20} />
          </PricingPlan>
        </PricingPlans>
      </PricingTable>,
    );
    expect(screen.getByText("20 EURO")).toBeInTheDocument();
  });

  it("PricingPrice with a NaN amount shows a dash and no billing line", () => {
    const { container } = render(
      <PricingTable currency="EUR">
        <PricingPlans>
          <PricingPlan>
            <PricingPrice monthly={Number.NaN} />
          </PricingPlan>
        </PricingPlans>
      </PricingTable>,
    );
    expect(container.textContent).not.toMatch(/NaN/);
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByText("Billed monthly")).toBeNull();
  });

  it("pricingSavings never returns NaN", () => {
    expect(pricingSavings(20, Number.NaN)).toBe(0);
    expect(pricingSavings(20, 192)).toBe(20);
  });
});
