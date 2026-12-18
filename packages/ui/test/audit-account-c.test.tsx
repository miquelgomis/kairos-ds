import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AccountHomeGrid, AccountHomeTile } from "../src/components/account-home.tsx";
import { DataExportRequest } from "../src/components/data-export-request.tsx";
import { MagicLinkSent } from "../src/components/magic-link-sent.tsx";
import { ProfileCompleteness } from "../src/components/profile-completeness.tsx";
import { SettingsNav } from "../src/components/settings-nav.tsx";

// Audit 15 (Account) MEDIA #3: data:, javascript: and vbscript: hrefs from data were rendered as clickable links.

const bad = ["data:text/html,<script>alert(1)</script>", "vbscript:x", "javascript:alert(1)"];
const hrefs = (container: HTMLElement) => [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));

describe("account hrefs refuse dangerous schemes", () => {
  it.each(bad)("AccountHomeTile drops %s", (href) => {
    const { container } = render(
      <AccountHomeGrid>
        <AccountHomeTile href={href} title="Security" />
      </AccountHomeGrid>,
    );
    expect(hrefs(container)).toEqual([null]);
  });

  it("AccountHomeTile keeps a relative href", () => {
    const { container } = render(
      <AccountHomeGrid>
        <AccountHomeTile href="/account/security" title="Security" />
      </AccountHomeGrid>,
    );
    expect(hrefs(container)).toEqual(["/account/security"]);
  });

  it.each(bad)("DataExportRequest makes no download link of %s", (href) => {
    const { container } = render(<DataExportRequest current={{ id: "e1", requestedAt: new Date(2026, 0, 1), status: "ready", href }} />);
    expect(hrefs(container)).toEqual([]);
    expect(screen.getByRole("button", { name: /Download/ })).toBeInTheDocument();
  });

  it.each(bad)("MagicLinkSent makes no mail app link of %s", (href) => {
    const { container } = render(<MagicLinkSent email="ines@example.com" mailApps={[{ name: "Mail", href }, { name: "Gmail", href: "https://mail.google.com/" }]} />);
    expect(hrefs(container)).toEqual(["https://mail.google.com/"]);
  });

  it.each(bad)("ProfileCompleteness makes no link of %s", (href) => {
    const { container } = render(<ProfileCompleteness items={[{ id: "a", label: "Photo", done: false, href }]} />);
    expect(hrefs(container)).toEqual([]);
  });

  it.each(bad)("SettingsNav makes no link of %s", (href) => {
    const { container } = render(<SettingsNav groups={[{ items: [{ id: "x", label: "Security", href }, { id: "y", label: "Profile", href: "/profile" }] }]} />);
    expect(hrefs(container)).toEqual(["/profile"]);
    expect(screen.getByRole("button", { name: "Security" })).toBeInTheDocument();
  });
});
