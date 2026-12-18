/* Audit 22 (Email, 0.4.17), MEDIA 1: image srcs are sanitized like hrefs, and checkEmail flags them. */
import { describe, expect, it } from "vitest";
import { checkEmail, EmailFooter, EmailImage, EmailItems, EmailLayout, renderEmail } from "../src/areas/email.ts";

describe("EmailKit image srcs", () => {
  it("drops javascript: and data:text/html srcs from logo, images, item images and social icons", async () => {
    const { html } = await renderEmail(
      <EmailLayout
        brand={{ name: "Shop", href: "https://example.com", logoSrc: "javascript:alert(1)" }}
        footer={<EmailFooter social={[{ label: "X", href: "https://x.com", iconSrc: " JaVaScRiPt:alert(2)" }]} />}
      >
        <EmailImage src="javascript:alert(3)" alt="Hero" width={600} height={300} />
        <EmailImage src="data:text/html,<script>alert(4)</script>" alt="Hero 2" width={600} height={300} />
        <EmailItems currency="EUR" items={[{ name: "Mug", unitPrice: 100, imageSrc: "javascript:alert(5)", imageAlt: "Mug" }]} />
      </EmailLayout>,
    );
    expect(html.toLowerCase()).not.toContain("javascript:");
    expect(html).not.toContain("data:text/html");
    const check = checkEmail(html);
    expect(check.issues.filter((i) => i.rule === "img-src").length).toBeGreaterThanOrEqual(4);
    expect(check.ok).toBe(false);
  });

  it("keeps https, relative and data: image srcs", async () => {
    const png = "data:image/png;base64,iVBORw0KGgo=";
    const { html } = await renderEmail(
      <EmailLayout brand={{ name: "Shop", href: "https://example.com", logoSrc: "https://cdn.example.com/logo.png" }}>
        <EmailImage src="/hero.jpg" alt="Hero" width={600} height={300} />
        <EmailImage src={png} alt="Dot" width={10} height={10} />
      </EmailLayout>,
    );
    expect(html).toContain('src="https://cdn.example.com/logo.png"');
    expect(html).toContain('src="/hero.jpg"');
    expect(html).toContain(png);
    expect(checkEmail(html).issues.filter((i) => i.rule === "img-src")).toEqual([]);
  });

  it("checkEmail flags unsafe srcs in hand-written HTML, entity-encoded ones too", () => {
    const html = '<html lang="en"><img src="java&#x73;cript:alert(1)" alt="x" width="1"><img src=\'javascript:alert(1)\' alt="y" width="1"></html>';
    expect(checkEmail(html).issues.filter((i) => i.rule === "img-src")).toHaveLength(2);
  });
});
