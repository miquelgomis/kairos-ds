import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "EmailKit",
  slug: "email-kit",
  kind: "core",
  group: "Email",
  summary:
    "Primitives that build any email as table-based HTML with inline, literal Kairos colours (light, plus dark mode where clients allow it), and renderEmail() that returns the HTML, its plain-text twin, the subject and the preheader. Kairos builds the email; your provider sends it.",
  use: [
    "Transactional mail: sign-in codes and magic links, email verification, password resets, security alerts, invitations",
    "Commerce and billing: order receipts with line items and totals, invoices, payment reminders and failed payments, shipping updates",
    "Bookings and appointments, account notices, digests, newsletters and simple marketing",
  ],
  avoid: [
    "Heavily art-directed campaigns with many images: use a dedicated email design tool",
    "Anything shown inside the product itself: use the regular components",
  ],
  parts: [
    { name: "EmailLayout", slot: "(none: email markup carries no data attributes)", description: "Document: lang and dir (RTL), head with the dark sheet, hidden preheader with spacer, 600px fluid column with an Outlook ghost table, brand line, card, footer slot." },
    { name: "EmailFooter", slot: "(none)", description: "Why the reader got it, unsubscribe and preferences, links, social links, legal name and postal address." },
    { name: "EmailSection", slot: "(none)", description: "A full-width block, plain or as a recessed panel." },
    { name: "EmailColumns / EmailColumn", slot: "(none)", description: "Side-by-side columns (span ratios) that stack on narrow screens without media queries." },
    { name: "EmailHeading", slot: "(none)", description: "h1–h3 in the display face." },
    { name: "EmailText", slot: "(none)", description: "Paragraph; strings get **bold** and auto-linked URLs. tone default | muted, size md | sm." },
    { name: "EmailLink", slot: "(none)", description: "Inline link in the link colour." },
    { name: "EmailButton", slot: "(none)", description: "Bulletproof pill: a padded link, a VML round rectangle in Outlook for Windows, optional URL fallback line." },
    { name: "EmailImage", slot: "(none)", description: "Image with required alt and intrinsic width and height (no layout jump), scales down on phones, optional link." },
    { name: "EmailDivider / EmailSpacer", slot: "(none)", description: "A rule with space; fixed vertical space." },
    { name: "EmailList", slot: "(none)", description: "Bulleted or numbered rows built as a table." },
    { name: "EmailCallout", slot: "(none)", description: "info | success | warning | danger note with a coloured edge AND a text label (Note, Done, Heads up, Important)." },
    { name: "EmailCode", slot: "(none)", description: "One-time code: large, mono, spaced, selectable, with an expiry note." },
    { name: "EmailFacts", slot: "(none)", description: "Key and value rows in a recessed panel; stacks under 480px." },
    { name: "EmailItems / EmailTotals", slot: "(none)", description: "Line items (thumbnail, name, details, qty × unit price, amount) and subtotal, discount, shipping, tax, extra rows and total; money through lib/format in the email's locale." },
    { name: "EmailAddress", slot: "(none)", description: "Postal address block with an optional label." },
    { name: "EmailProgress", slot: "(none)", description: "Steps for a shipment or a booking: bars plus ✓ / ● marks and state words, readable without colour." },
    { name: "renderEmail", slot: "(function)", description: "async (element, { locale, theme, dir }) => { html, text, subject, preheader }. Loads react-dom/server on first call. Uses no React context or hooks while rendering, so it works in a Next route handler or server action, where the components get React's server-component build." },
    { name: "emailToText", slot: "(function)", description: "Plain-text twin of any HTML: links as label (url), buttons as label: url, facts and totals as label: value, steps one per line." },
    { name: "checkEmail", slot: "(function, lib/email-check)", description: "Linter: CSS variables, modern colour functions, flex/grid, positioning, scripts, image alt, width and safe src (an unsafe src the kit dropped shows up here), size over Gmail's ~102 KB clip, missing preheader or lang, buttons without href, links without text." },
    { name: "toEmailColor / emailLight / emailDark", slot: "(lib/email-tokens)", description: "Resolved token values as hex; oklch() converted to sRGB hex; CSS variables refused." },
  ],
  variants: [
    { name: "EmailButton variant", values: ["primary", "outline"], default: "primary" },
    { name: "EmailCallout tone", values: ["info", "success", "warning", "danger"], default: "info" },
    { name: "EmailSection tone", values: ["default", "raised"], default: "default" },
  ],
  props: [
    { name: "EmailLayout subject / preheader", type: "string", description: "Subject goes to <title> and renderEmail's result; the preheader is the inbox preview line, hidden and padded in the body." },
    { name: "EmailLayout brand", type: "{ name, logoSrc?, logoWidth?, logoHeight?, href? } | ReactNode", description: "Name or logo above the card. Use an absolute PNG URL: Gmail and Outlook do not show SVG." },
    { name: "EmailLayout footer", type: "ReactNode", description: "Usually <EmailFooter reason unsubscribeHref preferencesHref company address links social />." },
    { name: "EmailLayout lang / dir / locale", type: "string / \"ltr\" | \"rtl\" / string", default: "\"en\" / \"ltr\" / lang", description: "Document language and direction; locale for money and numbers." },
    { name: "EmailLayout theme", type: "{ light?, dark?: Partial<EmailPalette> | null, fonts? }", description: "Brand colours in any CSS colour (oklch becomes hex); dark: null leaves dark mode to the client." },
    { name: "EmailButton href / children / fallback / fullWidth / width / align", type: "string / string / string / boolean / number / start", description: "Label must be plain text (VML). width is used by Outlook only." },
    { name: "EmailImage src / alt / width / height", type: "string / string / number / number", description: "All required: alt=\"\" only for decoration. A src that is not http(s), relative or a data: image (javascript:, data:text/html) is dropped, here and in brand logoSrc, item imageSrc and footer iconSrc; checkEmail reports the image." },
    { name: "EmailItems items / currency / locale", type: "{ name, description?, quantity?, unitPrice, amount?, imageSrc?, imageAlt? }[] / ISO 4217 / string", description: "Amounts in major units." },
    { name: "EmailTotals subtotal / discount / shipping / tax / extra / total / labels", type: "number / … / Partial<labels>", description: "shipping 0 reads Free; discount is shown as a deduction." },
    { name: "EmailFacts rows / valueAlign", type: "{ label, value, strong? }[] / \"start\" | \"end\"", description: "end aligns values like amounts." },
    { name: "EmailProgress steps / current / stateLabels", type: "{ label, detail? }[] / number / Partial<{ done, current, upcoming }>", description: "Earlier steps are done." },
    { name: "renderEmail options", type: "{ locale?, theme?, dir?, renderToStaticMarkup? }", description: "Defaults under the layout's own props; inject a renderer where react-dom/server cannot be imported." },
  ],
  states: [],
  tokens: ["background", "card", "foreground", "muted-foreground", "border", "rule", "raised", "primary", "primary-foreground", "info", "success", "warning", "destructive", "radius-2xl (16px)", "radius-lg (12px)", "radius-full"],
  motion: [],
  accessibility: {
    role: "document (lang and dir set); layout tables are role=presentation",
    keyboard: [],
    notes: [
      "Client limits this kit designs around: no CSS variables, no oklch, no flex, grid or positioning, no external stylesheets or scripts, web fonts only in Apple Mail and a few others (system stacks follow the Kairos faces), no SVG images in Gmail or Outlook, Outlook for Windows renders with Word (VML buttons, ghost tables, fixed widths), Gmail clips messages over about 102 KB.",
      "Layout is fluid-hybrid: it holds without media queries; the <style> block only adds phone spacing and dark mode.",
      "Dark mode applies where the client honours prefers-color-scheme (Apple Mail, iOS Mail, Outlook.com via [data-ogsc]); Gmail apps and Outlook mobile invert on their own, and the light palette is chosen so that inversion still reads.",
      "Meaning never rests on colour: callouts carry a text label, progress steps carry ✓ / ● marks and state words.",
      "Always send the plain-text twin (multipart/alternative): some readers and spam filters use it.",
      "Kairos only builds the email. Sending stays with your provider (Resend, Postmark, Amazon SES, Nodemailer…), which also handles List-Unsubscribe headers.",
    ],
  },
  registryDependencies: ["email-tokens", "email-check", "format"],
  dependencies: [],
  example: `// app/api/orders/[id]/confirm/route.ts
const { html, text, subject } = await renderEmail(
  <EmailLayout subject="Order #40218 confirmed" preheader="Arriving 17 to 19 December" brand={{ name: "Oak & Thread" }} locale="es-ES"
    footer={<EmailFooter reason="You placed an order at Oak & Thread." company="Oak & Thread S.L." address="Calle del Pez 8, Madrid" />}>
    <EmailHeading>Thanks, your order is confirmed</EmailHeading>
    <EmailItems currency="EUR" items={order.items} />
    <EmailTotals currency="EUR" subtotal={92} shipping={4.9} total={96.9} />
    <EmailButton href={order.url}>View your order</EmailButton>
  </EmailLayout>,
);
// Any provider: Resend shown; Postmark (HtmlBody/TextBody), SES (Body.Html/Body.Text) and Nodemailer (html/text) take the same two strings.
await resend.emails.send({ from: "orders@oakandthread.example", to: customer.email, subject: subject!, html, text });`,
});
