import * as React from "react";
import { sanitizeImgElementSrc, sanitizeUrl } from "../lib/url.ts";
import { formatCurrency } from "../lib/format.ts";
import {
  defaultEmailTheme,
  emailMetrics,
  toEmailPalette,
  type EmailPalette,
  type EmailTheme,
} from "../lib/email-tokens.ts";

/*
 * Email-safe building blocks. Everything renders to table-based HTML with
 * inline styles and literal colours, because mail clients ignore CSS
 * variables, flex, grid and positioning. The layout is fluid-hybrid: it
 * works without media queries (max-width divs, Outlook ghost tables); the
 * one <style> block only adds dark mode and phone spacing as an enhancement.
 *
 * No "use client" and no module-level React context: these run in route
 * handlers, server actions, jobs, scripts and the browser alike.
 */

// ── Context ─────────────────────────────────────────────────────────────

export interface EmailSettings {
  theme: EmailTheme;
  /** BCP 47 locale for money and numbers. */
  locale: string;
  dir: "ltr" | "rtl";
}

const defaultSettings: EmailSettings = { theme: defaultEmailTheme, locale: "en", dir: "ltr" };

/*
 * Settings reach the blocks in two ways. Inside renderEmail, a render scope:
 * renderToStaticMarkup is synchronous, so a module variable set for the
 * length of that call (and filled in by EmailLayout, which renders before its
 * children) carries them without any hook. That is what makes renderEmail
 * work in a Next route handler, where the components get React's
 * server-component build (no createContext, no useContext) while the renderer
 * runs on the regular build. Outside renderEmail (a client preview, a test
 * render) a React context carries them, when this React has one.
 */
let renderScope: Partial<EmailSettings> | null = null;
const reactApi = React as { createContext?: typeof React.createContext; useContext?: typeof React.useContext };
const readContext = reactApi.useContext;
const contextAvailable = typeof reactApi.createContext === "function" && typeof readContext === "function";

let SettingsContext: React.Context<Partial<EmailSettings>> | null = null;
// Created on first use, not at import: React's server-component build has no createContext.
function settingsContext() {
  SettingsContext ??= reactApi.createContext!<Partial<EmailSettings>>({});
  return SettingsContext;
}
/** EmailLayout's settings for its children while renderEmail is rendering. */
function enterRenderScope(settings: Partial<EmailSettings>) {
  if (renderScope) Object.assign(renderScope, settings);
}
/** The same context object every render (a module singleton), so it is not a component made during render. */
function SettingsProvider({ value, children }: { value: Partial<EmailSettings>; children: React.ReactNode }) {
  if (renderScope || !contextAvailable) return <>{children}</>;
  return React.createElement(settingsContext().Provider, { value }, children);
}
function outerSettings(): Partial<EmailSettings> {
  if (renderScope) return renderScope;
  return contextAvailable ? readContext!(settingsContext()) : {};
}
function emailSettings(): EmailSettings {
  return { ...defaultSettings, ...outerSettings() };
}

/**
 * An image src the HTML may carry: http(s), relative, or a data: image.
 * javascript:, data:text/html and the like are dropped, leaving an <img>
 * without src (its alt still shows) that checkEmail reports.
 */
function imgSrc(src: string | null | undefined): string | undefined {
  return sanitizeImgElementSrc(src) ?? undefined;
}

/** Class names the dark stylesheet targets. */
const k = {
  bg: "k-bg",
  card: "k-card",
  fg: "k-fg",
  muted: "k-muted",
  link: "k-link",
  raised: "k-raised",
  border: "k-border",
  rule: "k-rule",
  btn: "k-btn",
  btnOutline: "k-btn-outline",
  barDone: "k-bar-done",
  barTodo: "k-bar-todo",
  info: "k-tone-info",
  success: "k-tone-success",
  warning: "k-tone-warning",
  danger: "k-tone-danger",
} as const;

function darkRules(p: EmailPalette, prefix: string) {
  const s = (sel: string) => `${prefix}${sel}`;
  return [
    `${s(`.${k.bg}`)}{background-color:${p.background}!important}`,
    `${s(`.${k.card}`)}{background-color:${p.card}!important;border-color:${p.border}!important}`,
    `${s(`.${k.fg}`)}{color:${p.foreground}!important}`,
    `${s(`.${k.muted}`)}{color:${p.muted}!important}`,
    `${s(`.${k.link}`)}{color:${p.link}!important}`,
    `${s(`.${k.raised}`)}{background-color:${p.raised}!important}`,
    `${s(`.${k.border}`)}{border-color:${p.border}!important}`,
    `${s(`.${k.rule}`)}{border-color:${p.rule}!important}`,
    `${s(`.${k.btn}`)}{background-color:${p.primary}!important;border-color:${p.primary}!important;color:${p.primaryForeground}!important}`,
    `${s(`.${k.btnOutline}`)}{background-color:transparent!important;border-color:${p.foreground}!important;color:${p.foreground}!important}`,
    `${s(`.${k.barDone}`)}{background-color:${p.foreground}!important}`,
    `${s(`.${k.barTodo}`)}{background-color:${p.rule}!important}`,
    `${s(`.${k.info}`)}{border-color:${p.info}!important}`,
    `${s(`.${k.success}`)}{border-color:${p.success}!important}`,
    `${s(`.${k.warning}`)}{border-color:${p.warning}!important}`,
    `${s(`.${k.danger}`)}{border-color:${p.destructive}!important}`,
  ].join("\n");
}

function stylesheet(theme: EmailTheme) {
  const rules = [
    "body{margin:0!important;padding:0!important;width:100%!important;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}",
    "table,td{mso-table-lspace:0pt;mso-table-rspace:0pt}",
    "img{border:0;line-height:100%;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic}",
    "a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}",
    "u+#body a{color:inherit;text-decoration:none}",
    `@media (max-width:${emailMetrics.mobile}px){.k-pad{padding:12px 6px!important}.k-card-pad{padding:24px 18px!important}.k-stack{display:block!important;width:100%!important;box-sizing:border-box}.k-stack-label{padding-bottom:0!important}.k-stack-value{padding-top:2px!important;border-top:none!important}.k-col{max-width:100%!important}}`,
  ];
  if (theme.dark) {
    rules.push(":root{color-scheme:light dark;supported-color-schemes:light dark}");
    rules.push(`@media (prefers-color-scheme:dark){\n${darkRules(theme.dark, "")}\n}`);
    rules.push(darkRules(theme.dark, "[data-ogsc] "));
  }
  return rules.join("\n");
}

/** Raw markup React cannot express (Outlook conditional comments, VML). renderEmail unwraps the carrier. */
function Raw({ html }: { html: string }) {
  return React.createElement("kairos-raw", { dangerouslySetInnerHTML: { __html: html } });
}

/** Attributes mail clients still honour but React's types do not list (bgcolor, valign, xmlns). */
const legacy = (attrs: Record<string, string | number | undefined>) => attrs as React.HTMLAttributes<HTMLElement>;

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function textOf(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

const presentation = { role: "presentation", cellPadding: 0, cellSpacing: 0, border: 0 } as const;

const start = (dir: "ltr" | "rtl") => (dir === "rtl" ? "right" : "left");
const end = (dir: "ltr" | "rtl") => (dir === "rtl" ? "left" : "right");

// ── Layout ──────────────────────────────────────────────────────────────

export interface EmailBrand {
  name: string;
  /** Absolute URL of a logo image (PNG or JPG: Gmail and Outlook do not show SVG). */
  logoSrc?: string;
  logoWidth?: number;
  logoHeight?: number;
  href?: string;
}

export interface EmailThemeOverride {
  light?: Partial<EmailPalette>;
  /** null leaves dark mode to the client (Gmail apps invert on their own). */
  dark?: Partial<EmailPalette> | null;
  fonts?: Partial<EmailTheme["fonts"]>;
}

export interface EmailLayoutProps {
  /** The line inbox lists show after the subject. Hidden in the message and padded so body text never leaks into it. */
  preheader?: string;
  /** The subject, written to <title> (some clients show it) and returned by renderEmail. */
  subject?: string;
  /** A name and optional logo above the card, or your own node. */
  brand?: EmailBrand | React.ReactNode;
  /** Usually <EmailFooter>: why the email came, how to stop it, the legal address. */
  footer?: React.ReactNode;
  lang?: string;
  dir?: "ltr" | "rtl";
  /** BCP 47 locale for money and numbers (EmailItems, EmailTotals). Defaults to renderEmail's or lang. */
  locale?: string;
  /** Override colours (any CSS colour, oklch converted to hex) or fonts. */
  theme?: EmailThemeOverride;
  /** Set false to drop the card and put content straight on the canvas. */
  card?: boolean;
  children?: React.ReactNode;
}

const PREHEADER_FILL = "͏‌ ".repeat(60);

function isBrand(value: unknown): value is EmailBrand {
  return typeof value === "object" && value !== null && !React.isValidElement(value) && "name" in value;
}

function mergeTheme(base: EmailTheme, override?: EmailThemeOverride): EmailTheme {
  if (!override) return base;
  return {
    light: { ...base.light, ...toEmailPalette(override.light ?? {}) },
    dark:
      override.dark === null || (base.dark === null && !override.dark)
        ? null
        : { ...(base.dark ?? defaultEmailTheme.dark!), ...toEmailPalette(override.dark ?? {}) },
    fonts: { ...base.fonts, ...override.fonts },
  };
}

/**
 * The whole document: head with the dark sheet, the hidden preheader, a
 * 600px fluid column (an Outlook ghost table keeps it at 600 there), the
 * brand line, the card and the footer.
 */
export function EmailLayout({ preheader, subject, brand, footer, lang = "en", dir: dirProp, locale: localeProp, theme: themeProp, card = true, children }: EmailLayoutProps) {
  const outer = outerSettings();
  const dir = dirProp ?? outer.dir ?? "ltr";
  const theme = mergeTheme(outer.theme ?? defaultEmailTheme, themeProp);
  const settings: EmailSettings = { theme, dir, locale: localeProp ?? outer.locale ?? lang };
  enterRenderScope(settings);
  const p = theme.light;
  const align = start(dir);
  const brandNode = isBrand(brand) ? (
    <a href={sanitizeUrl(brand.href) ?? undefined} className={k.fg} style={{ color: p.foreground, textDecoration: "none", fontFamily: theme.fonts.display, fontSize: 18, lineHeight: "24px", fontWeight: 700 }}>
      {brand.logoSrc ? (
        <img
          src={imgSrc(brand.logoSrc)}
          alt={brand.name}
          width={brand.logoWidth ?? 120}
          height={brand.logoHeight}
          style={{ display: "block", border: 0, width: brand.logoWidth ?? 120, height: brand.logoHeight ?? "auto" }}
        />
      ) : (
        brand.name
      )}
    </a>
  ) : (
    (brand as React.ReactNode)
  );

  return (
    <SettingsProvider value={settings}>
      <html lang={lang} dir={dir} {...legacy({ xmlns: "http://www.w3.org/1999/xhtml", "xmlns:v": "urn:schemas-microsoft-com:vml", "xmlns:o": "urn:schemas-microsoft-com:office:office" })}>
        <head>
          <meta httpEquiv="Content-Type" content="text/html; charset=UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="x-apple-disable-message-reformatting" />
          <meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no" />
          {theme.dark ? <meta name="color-scheme" content="light dark" /> : <meta name="color-scheme" content="light" />}
          {theme.dark ? <meta name="supported-color-schemes" content="light dark" /> : null}
          <title {...(subject ? { "data-k": "subject" } : {})}>{subject ?? preheader ?? ""}</title>
          <style dangerouslySetInnerHTML={{ __html: stylesheet(theme) }} />
          <Raw html="<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><style>td,th,div,p,a,h1,h2,h3{font-family:Arial,sans-serif}</style><![endif]-->" />
        </head>
        <body id="body" className={k.bg} style={{ margin: 0, padding: 0, backgroundColor: p.background, wordSpacing: "normal" }}>
          {preheader ? (
            <div
              className="k-preheader"
              data-k="preheader"
              style={{ display: "none", maxHeight: 0, overflow: "hidden", fontSize: 1, lineHeight: "1px", color: "transparent", opacity: 0, msoHide: "all" } as React.CSSProperties}
            >
              {preheader}
              {PREHEADER_FILL}
            </div>
          ) : null}
          <table {...presentation} width="100%" className={k.bg} {...legacy({ bgcolor: p.background })} style={{ backgroundColor: p.background }}>
            <tbody>
              <tr>
                <td align="center" className="k-pad" style={{ padding: "28px 12px" }}>
                  <Raw html={`<!--[if mso]><table role="presentation" width="${emailMetrics.width}" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->`} />
                  <div style={{ maxWidth: emailMetrics.width, margin: "0 auto", fontFamily: theme.fonts.sans, color: p.foreground, textAlign: align }}>
                    {brandNode ? (
                      <table {...presentation} width="100%">
                        <tbody>
                          <tr>
                            <td data-k="brand" style={{ padding: "0 4px 18px", textAlign: align }}>
                              {brandNode}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    ) : null}
                    {card ? (
                      <table {...presentation} width="100%" style={{ borderCollapse: "separate" }}>
                        <tbody>
                          <tr>
                            <td
                              className={`${k.card} k-card-pad`}
                              {...legacy({ bgcolor: p.card })}
                              style={{
                                backgroundColor: p.card,
                                border: `1px solid ${p.border}`,
                                borderRadius: emailMetrics.radiusCard,
                                padding: "34px 32px 18px",
                                color: p.foreground,
                                textAlign: align,
                              }}
                            >
                              {children}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    ) : (
                      children
                    )}
                    {footer}
                  </div>
                  <Raw html="<!--[if mso]></td></tr></table><![endif]-->" />
                </td>
              </tr>
            </tbody>
          </table>
        </body>
      </html>
    </SettingsProvider>
  );
}

export interface EmailFooterProps {
  /** Why this person got this email. Say it plainly; it lowers spam reports. */
  reason?: React.ReactNode;
  /** One-click unsubscribe page. Required for marketing and digests; omit for receipts and security mail. */
  unsubscribeHref?: string;
  unsubscribeLabel?: string;
  preferencesHref?: string;
  preferencesLabel?: string;
  /** Legal name and postal address (required for marketing in the EU and US). */
  company?: React.ReactNode;
  address?: React.ReactNode;
  /** Help centre, privacy policy, web version. */
  links?: readonly { label: string; href: string }[];
  /** Social profiles as text links; pass an icon (an absolute PNG URL) to show an image with the label as alt. */
  social?: readonly { label: string; href: string; iconSrc?: string }[];
  children?: React.ReactNode;
}

/** The small print under the card: the reason, unsubscribe and preferences, links, the legal address. */
export function EmailFooter({
  reason,
  unsubscribeHref,
  unsubscribeLabel = "Unsubscribe",
  preferencesHref,
  preferencesLabel = "Email preferences",
  company,
  address,
  links = [],
  social = [],
  children,
}: EmailFooterProps) {
  const { theme, dir } = emailSettings();
  const p = theme.light;
  const link = { color: p.muted, textDecoration: "underline" } as const;
  const actions = [
    ...(unsubscribeHref ? [{ label: unsubscribeLabel, href: unsubscribeHref }] : []),
    ...(preferencesHref ? [{ label: preferencesLabel, href: preferencesHref }] : []),
    ...links,
  ];
  const line = { margin: "0 0 8px" } as const;
  return (
    <table {...presentation} width="100%">
      <tbody>
        <tr>
          <td data-k="footer" className={k.muted} style={{ padding: "22px 4px 0", fontSize: 13, lineHeight: "20px", color: p.muted, textAlign: start(dir) }}>
            {social.length ? (
              <p style={line}>
                {social.map((s, i) => (
                  <React.Fragment key={s.href}>
                    {i > 0 ? " · " : null}
                    <a href={sanitizeUrl(s.href) ?? undefined} className={k.muted} style={link}>
                      {s.iconSrc ? <img src={imgSrc(s.iconSrc)} alt={s.label} width={20} height={20} style={{ display: "inline-block", width: 20, height: 20, verticalAlign: "middle", border: 0 }} /> : s.label}
                    </a>
                  </React.Fragment>
                ))}
              </p>
            ) : null}
            {reason ? <p style={line}>{reason}</p> : null}
            {children}
            {actions.length ? (
              <p style={line}>
                {actions.map((a, i) => (
                  <React.Fragment key={a.href + a.label}>
                    {i > 0 ? " · " : null}
                    <a href={sanitizeUrl(a.href) ?? undefined} className={k.muted} style={link}>
                      {a.label}
                    </a>
                  </React.Fragment>
                ))}
              </p>
            ) : null}
            {company || address ? (
              <p style={{ margin: 0 }}>
                {company}
                {company && address ? <br /> : null}
                {address}
              </p>
            ) : null}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export interface EmailSectionProps {
  /** "raised" sets the content in a recessed panel. */
  tone?: "default" | "raised";
  /** Inner padding in px (raised default 18, plain 0). */
  padding?: number;
  /** Space below in px. */
  spacing?: number;
  align?: "left" | "center" | "right";
  children?: React.ReactNode;
}

/** A full-width block of content, plain or as a recessed panel. */
export function EmailSection({ tone = "default", padding, spacing = 24, align, children }: EmailSectionProps) {
  const { theme, dir } = emailSettings();
  const p = theme.light;
  const raised = tone === "raised";
  return (
    <table {...presentation} width="100%" style={{ margin: `0 0 ${spacing}px`, borderCollapse: "separate" }}>
      <tbody>
        <tr>
          <td
            className={raised ? k.raised : undefined}
            {...(raised ? legacy({ bgcolor: p.raised }) : {})}
            style={{
              padding: padding ?? (raised ? 18 : 0),
              backgroundColor: raised ? p.raised : undefined,
              borderRadius: raised ? emailMetrics.radiusWell : undefined,
              textAlign: align ?? start(dir),
            }}
          >
            {children}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export interface EmailColumnsProps {
  /** Space between columns in px. */
  gap?: number;
  /** Width the columns share, in px: the card's inner width by default. */
  width?: number;
  spacing?: number;
  children?: React.ReactNode;
}

export interface EmailColumnProps {
  /** Share of the row, e.g. 1 and 2 for a third and two thirds. Default 1. */
  span?: number;
  valign?: "top" | "middle" | "bottom";
  align?: "left" | "center" | "right";
  children?: React.ReactNode;
}

/** One column of EmailColumns. */
export function EmailColumn({ children }: EmailColumnProps) {
  return <>{children}</>;
}

/**
 * Columns that sit side by side and stack on narrow screens without a media
 * query (fluid-hybrid inline blocks; Outlook gets a ghost table row).
 */
export function EmailColumns({ gap = 16, width = emailMetrics.width - 68, spacing = 24, children }: EmailColumnsProps) {
  const { dir } = emailSettings();
  const cols = React.Children.toArray(children).filter(React.isValidElement) as React.ReactElement<EmailColumnProps>[];
  const total = cols.reduce((n, c) => n + (c.props.span ?? 1), 0) || 1;
  return (
    <div style={{ fontSize: 0, textAlign: start(dir), margin: `0 0 ${spacing}px` }} {...legacy({ dir })}>
      <Raw html={`<!--[if mso]><table role="presentation" width="${width}" cellpadding="0" cellspacing="0" border="0"><tr><![endif]-->`} />
      {cols.map((col, i) => {
        const w = Math.floor((width * (col.props.span ?? 1)) / total);
        const valign = col.props.valign ?? "top";
        return (
          <React.Fragment key={i}>
            <Raw html={`<!--[if mso]><td width="${w}" valign="${valign}"><![endif]-->`} />
            <div className="k-col" style={{ display: "inline-block", verticalAlign: valign, width: "100%", maxWidth: w, fontSize: 16 }}>
              <table {...presentation} width="100%">
                <tbody>
                  <tr>
                    <td style={{ padding: i < cols.length - 1 ? (dir === "rtl" ? `0 0 ${gap}px ${gap}px` : `0 ${gap}px ${gap}px 0`) : `0 0 ${gap}px`, textAlign: col.props.align ?? start(dir), verticalAlign: valign }}>{col.props.children}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <Raw html="<!--[if mso]></td><![endif]-->" />
          </React.Fragment>
        );
      })}
      <Raw html="<!--[if mso]></tr></table><![endif]-->" />
    </div>
  );
}

// ── Text ────────────────────────────────────────────────────────────────

export interface EmailHeadingProps {
  level?: 1 | 2 | 3;
  align?: "left" | "center" | "right";
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

const headingSizes = { 1: [26, 32], 2: [20, 26], 3: [17, 24] } as const;

/** A title in the display face. One level 1 per email. */
export function EmailHeading({ level = 1, align, children, style }: EmailHeadingProps) {
  const { theme } = emailSettings();
  const [size, line] = headingSizes[level];
  const Tag = `h${level}` as "h1";
  return (
    <Tag
      className={k.fg}
      style={{
        margin: level === 1 ? "0 0 14px" : "26px 0 10px",
        fontFamily: theme.fonts.display,
        fontSize: size,
        lineHeight: `${line}px`,
        fontWeight: 700,
        letterSpacing: "-0.02em",
        color: theme.light.foreground,
        textAlign: align,
        ...style,
      }}
    >
      {children}
    </Tag>
  );
}

const URL_OR_BOLD = /(\*\*[^*]+\*\*|https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g;

/** Turns **bold** and bare URLs in a string into <strong> and links. */
export function emailRichText(text: string, palette: EmailPalette): React.ReactNode[] {
  return text.split(URL_OR_BOLD).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part.startsWith("**")) return <strong key={i} style={{ fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
    return (
      <a key={i} href={part} className={k.link} style={{ color: palette.link, textDecoration: "underline", wordBreak: "break-all" }}>
        {part}
      </a>
    );
  });
}

/**
 * Rich text over mixed children: adjacent strings and numbers are joined first, so
 * `Put **{name}** in` works when name is a string. The ** markers must wrap text, not elements.
 */
export function emailRichChildren(children: React.ReactNode, palette: EmailPalette): React.ReactNode[] {
  const runs: React.ReactNode[] = [];
  let text: string | null = null;
  for (const child of React.Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      text = (text ?? "") + String(child);
      continue;
    }
    if (text !== null) runs.push(text);
    text = null;
    runs.push(child);
  }
  if (text !== null) runs.push(text);
  return runs.map((run, i) =>
    typeof run === "string" ? <React.Fragment key={`t${i}`}>{emailRichText(run, palette)}</React.Fragment> : run,
  );
}

export interface EmailTextProps {
  /** Strings get **bold** and auto-linked URLs. Adjacent strings are joined, so `Put **{name}** in` works; the markers must wrap text, not elements. */
  children?: React.ReactNode;
  tone?: "default" | "muted";
  size?: "md" | "sm";
  align?: "left" | "center" | "right";
  style?: React.CSSProperties;
}

/** A paragraph. */
export function EmailText({ children, tone = "default", size = "md", align, style }: EmailTextProps) {
  const { theme } = emailSettings();
  const p = theme.light;
  const content = emailRichChildren(children, p);
  return (
    <p
      className={tone === "muted" ? k.muted : k.fg}
      style={{
        margin: "0 0 16px",
        fontSize: size === "sm" ? 14 : 16,
        lineHeight: size === "sm" ? "21px" : "24px",
        color: tone === "muted" ? p.muted : p.foreground,
        textAlign: align,
        ...style,
      }}
    >
      {content}
    </p>
  );
}

/** An inline link in the link colour. */
export function EmailLink({ href, children, style }: { href: string; children?: React.ReactNode; style?: React.CSSProperties }) {
  const { theme } = emailSettings();
  return (
    <a href={sanitizeUrl(href) ?? undefined} className={k.link} style={{ color: theme.light.link, textDecoration: "underline", ...style }}>
      {children}
    </a>
  );
}

// ── Button ──────────────────────────────────────────────────────────────

export interface EmailButtonProps {
  href: string;
  /** Plain text: Outlook's VML button cannot hold markup. */
  children: React.ReactNode;
  variant?: "primary" | "outline";
  /** Width in px for Outlook (VML needs one). Default: estimated from the label. */
  width?: number;
  /** Stretch to the column width. */
  fullWidth?: boolean;
  align?: "left" | "center" | "right";
  /**
   * Shows the URL under the button for clients that block it. true uses the default label
   * ("Button not working? Paste this link:"); a string is read as the label, unless it is a URL.
   */
  fallback?: boolean | string;
  /** The text before the fallback URL. Setting it turns the fallback on. */
  fallbackLabel?: string;
}

const DEFAULT_FALLBACK_LABEL = "Button not working? Paste this link:";

/** The label to show before the fallback URL, or null for none. A URL passed as the label (a common mix-up) means "on". */
function fallbackText(fallback: boolean | string | undefined, fallbackLabel: string | undefined): string | null {
  const label = fallbackLabel?.trim();
  if (label) return label;
  if (fallback === true) return DEFAULT_FALLBACK_LABEL;
  if (typeof fallback !== "string" || !fallback.trim()) return null;
  return /^(https?:|mailto:|tel:|\/)/i.test(fallback.trim()) ? DEFAULT_FALLBACK_LABEL : fallback.trim();
}

/**
 * A bulletproof button: a padded link everywhere, a VML round rectangle in
 * Outlook for Windows. 44px tall, a pill like every Kairos button.
 */
export function EmailButton({ href: hrefProp, children, variant = "primary", width, fullWidth = false, align, fallback, fallbackLabel }: EmailButtonProps) {
  const { theme, dir } = emailSettings();
  // The Outlook (VML) copy is a raw string React can't guard: only http(s), mailto:, tel: and relative links.
  const href = sanitizeUrl(hrefProp) ?? "#";
  const p = theme.light;
  const label = textOf(children);
  const fallbackCopy = fallbackText(fallback, fallbackLabel);
  const h = emailMetrics.buttonHeight;
  const w = fullWidth ? emailMetrics.width - 64 : (width ?? Math.max(140, Math.round(label.length * 9 + 56)));
  const primary = variant === "primary";
  const bg = primary ? p.primary : p.card;
  const fg = primary ? p.primaryForeground : p.foreground;
  const side = align ?? start(dir);
  const vml =
    `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${escapeHtml(href)}" ` +
    `style="height:${h}px;v-text-anchor:middle;width:${w}px;" arcsize="50%" ` +
    (primary ? `stroke="f" fillcolor="${bg}">` : `strokecolor="${p.foreground}" fillcolor="${bg}">`) +
    `<w:anchorlock/><center style="color:${fg};font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">${escapeHtml(label)}</center></v:roundrect><![endif]-->` +
    `<!--[if !mso]><!-->`;
  return (
    <table {...presentation} width="100%" style={{ margin: "6px 0 22px" }}>
      <tbody>
        <tr>
          <td data-k="button" align={side} style={{ textAlign: side }}>
            <Raw html={vml} />
            <a
              href={href}
              className={primary ? k.btn : k.btnOutline}
              style={{
                display: fullWidth ? "block" : "inline-block",
                boxSizing: "border-box",
                minWidth: 120,
                backgroundColor: primary ? bg : "transparent",
                color: fg,
                border: `1px solid ${primary ? bg : p.foreground}`,
                borderRadius: emailMetrics.radiusPill,
                padding: "11px 26px",
                fontFamily: theme.fonts.sans,
                fontSize: 16,
                lineHeight: "20px",
                fontWeight: 600,
                textAlign: "center",
                textDecoration: "none",
                msoHide: "all",
              } as React.CSSProperties}
            >
              {label}
            </a>
            <Raw html="<!--<![endif]-->" />
            {fallbackCopy && href !== "#" ? (
              <p data-k="button-fallback" className={k.muted} style={{ margin: "12px 0 0", fontSize: 13, lineHeight: "19px", color: p.muted, textAlign: start(dir) }}>
                {fallbackCopy}{" "}
                <a href={href} className={k.link} style={{ color: p.link, textDecoration: "underline", wordBreak: "break-all" }}>
                  {href}
                </a>
              </p>
            ) : null}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

// ── Media and spacing ───────────────────────────────────────────────────

export interface EmailImageProps {
  /** Absolute URL. PNG, JPG or GIF: SVG and WebP are not shown everywhere. */
  src: string;
  /** Required. Describe the image, or pass "" when it is decoration. Many clients block images by default. */
  alt: string;
  /** Intrinsic width in px. Outlook uses it; elsewhere the image scales down to fit. */
  width: number;
  /** Intrinsic height in px, so the layout does not jump while images load. */
  height: number;
  href?: string;
  align?: "left" | "center" | "right";
  /** Rounded corners in px. */
  radius?: number;
  spacing?: number;
}

/** An image with fixed intrinsic size that scales down on phones. */
export function EmailImage({ src, alt, width, height, href, align, radius = emailMetrics.radiusWell, spacing = 20 }: EmailImageProps) {
  const { theme, dir } = emailSettings();
  const img = (
    <img
      src={imgSrc(src)}
      alt={alt}
      width={width}
      height={height}
      style={{
        display: "block",
        width: "100%",
        maxWidth: width,
        height: "auto",
        border: 0,
        borderRadius: radius,
        margin: align === "center" ? "0 auto" : undefined,
        color: theme.light.muted,
        fontSize: 14,
      }}
    />
  );
  return (
    <table {...presentation} width="100%" style={{ margin: `0 0 ${spacing}px` }}>
      <tbody>
        <tr>
          <td align={align ?? start(dir)}>{href && sanitizeUrl(href) ? <a href={sanitizeUrl(href)!}>{img}</a> : img}</td>
        </tr>
      </tbody>
    </table>
  );
}

/** Vertical space that holds in every client (a fixed-height cell). */
export function EmailSpacer({ size = 24 }: { size?: number }) {
  return (
    <table {...presentation} width="100%">
      <tbody>
        <tr>
          <td data-k="spacer" style={{ height: size, fontSize: 0, lineHeight: `${size}px` }}>
            &nbsp;
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** Space and a 1px rule between sections. */
export function EmailDivider({ spacing = 24 }: { spacing?: number }) {
  const { theme } = emailSettings();
  return (
    <table {...presentation} width="100%" style={{ margin: `${spacing}px 0` }}>
      <tbody>
        <tr>
          <td data-k="divider" className={k.border} style={{ borderTop: `1px solid ${theme.light.border}`, fontSize: 0, lineHeight: 0, height: 1 }}>
            &nbsp;
          </td>
        </tr>
      </tbody>
    </table>
  );
}

// ── Lists, callouts, codes ──────────────────────────────────────────────

export interface EmailListProps {
  items: readonly React.ReactNode[];
  ordered?: boolean;
}

/** Bulleted or numbered rows as a table, so markers line up in every client. Strings get **bold** and links. */
export function EmailList({ items, ordered = false }: EmailListProps) {
  const { theme } = emailSettings();
  const p = theme.light;
  return (
    <table {...presentation} width="100%" style={{ margin: "0 0 18px" }}>
      <tbody>
        {items.map((item, i) => (
          <tr key={i}>
            <td
              data-k={ordered ? "ordinal" : "bullet"}
              width={28}
              className={k.muted}
              style={{ width: 28, padding: "0 0 10px", verticalAlign: "top", fontSize: 16, lineHeight: "24px", color: p.muted, fontWeight: ordered ? 600 : 400 }}
            >
              {ordered ? `${i + 1}.` : "•"}
            </td>
            <td data-k="item" className={k.fg} style={{ padding: "0 0 10px", verticalAlign: "top", fontSize: 16, lineHeight: "24px", color: p.foreground }}>
              {typeof item === "string" ? emailRichText(item, p) : item}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export type EmailTone = "info" | "success" | "warning" | "danger";

const toneLabel: Record<EmailTone, string> = { info: "Note", success: "Done", warning: "Heads up", danger: "Important" };

export interface EmailCalloutProps {
  tone?: EmailTone;
  /** The text label that carries the meaning (never colour alone). Default per tone: Note, Done, Heads up, Important. */
  label?: string;
  title?: React.ReactNode;
  /** Strings get **bold** and links. */
  children?: React.ReactNode;
}

/** A boxed note with a coloured edge and a text label: a warning, a confirmation, a tip. */
export function EmailCallout({ tone = "info", label, title, children }: EmailCalloutProps) {
  const { theme, dir } = emailSettings();
  const p = theme.light;
  const colour = { info: p.info, success: p.success, warning: p.warning, danger: p.destructive }[tone];
  const toneClass = { info: k.info, success: k.success, warning: k.warning, danger: k.danger }[tone];
  const edge = dir === "rtl" ? "borderRight" : "borderLeft";
  const body = typeof children === "string" ? emailRichText(children, p) : children;
  return (
    <table {...presentation} width="100%" style={{ margin: "0 0 22px", borderCollapse: "separate" }}>
      <tbody>
        <tr>
          <td
            data-k="callout"
            className={`${k.raised} ${toneClass}`}
            {...legacy({ bgcolor: p.raised })}
            style={{ backgroundColor: p.raised, [edge]: `4px solid ${colour}`, borderRadius: 8, padding: "14px 18px", fontSize: 15, lineHeight: "22px", color: p.foreground }}
          >
            <p className={k.fg} style={{ margin: title || body ? "0 0 4px" : 0, fontWeight: 700, color: p.foreground }}>
              {label ?? toneLabel[tone]}
              {title ? <>: {title}</> : null}
            </p>
            {body ? <div className={k.fg} style={{ color: p.foreground }}>{body}</div> : null}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** A one-time code, big and in mono, selectable, with an expiry note. */
export function EmailCode({ children, note }: { children: React.ReactNode; note?: React.ReactNode }) {
  const { theme } = emailSettings();
  const p = theme.light;
  return (
    <table {...presentation} width="100%" style={{ margin: "0 0 22px", borderCollapse: "separate" }}>
      <tbody>
        <tr>
          <td
            data-k="code"
            align="center"
            className={`${k.raised} ${k.fg}`}
            {...legacy({ bgcolor: p.raised })}
            style={{
              backgroundColor: p.raised,
              borderRadius: emailMetrics.radiusWell,
              padding: "20px 12px",
              fontFamily: theme.fonts.mono,
              fontSize: 32,
              lineHeight: "40px",
              fontWeight: 500,
              // spacing between digits so a code is read one character at a time; machine text, not a label
              letterSpacing: "0.25em",
              color: p.foreground,
              userSelect: "all",
            } as React.CSSProperties}
          >
            {children}
          </td>
        </tr>
        {note ? (
          <tr>
            <td align="center" className={k.muted} style={{ padding: "10px 0 0", fontSize: 13, lineHeight: "19px", color: p.muted }}>
              {note}
            </td>
          </tr>
        ) : null}
      </tbody>
    </table>
  );
}

// ── Facts, items, totals, address, progress ─────────────────────────────

export interface EmailFact {
  label: React.ReactNode;
  value: React.ReactNode;
  /** Values are semibold; false sets this one in regular weight. */
  strong?: boolean;
}

export interface EmailFactsProps {
  rows: readonly EmailFact[];
  /** "end" lines values up on the far side, like amounts. */
  valueAlign?: "start" | "end";
  style?: React.CSSProperties;
}

/** Key and value rows in a recessed panel: a booking, a device, an invoice. Stacks on phones. */
export function EmailFacts({ rows, valueAlign = "start", style }: EmailFactsProps) {
  const { theme, dir } = emailSettings();
  const p = theme.light;
  return (
    <table
      {...presentation}
      width="100%"
      className={k.raised}
      {...legacy({ bgcolor: p.raised })}
      style={{ backgroundColor: p.raised, borderRadius: emailMetrics.radiusWell, margin: "0 0 22px", borderCollapse: "separate", ...style }}
    >
      <tbody>
        {rows.map((row, i) => {
          const border = i > 0 ? `1px solid ${p.rule}` : "none";
          return (
            <tr key={i}>
              <td
                data-k="fact-label"
                className={`k-stack k-stack-label ${k.muted} ${k.rule}`}
                width="42%"
                style={{ padding: "11px 18px", borderTop: border, fontSize: 14, lineHeight: "20px", color: p.muted, verticalAlign: "top", textAlign: start(dir) }}
              >
                {row.label}
              </td>
              <td
                data-k="fact-value"
                className={`k-stack k-stack-value ${k.fg} ${k.rule}`}
                style={{
                  padding: "11px 18px",
                  borderTop: border,
                  fontSize: 14,
                  lineHeight: "20px",
                  fontWeight: row.strong === false ? 400 : 600,
                  color: p.foreground,
                  verticalAlign: "top",
                  textAlign: valueAlign === "end" ? end(dir) : start(dir),
                }}
              >
                {row.value}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export interface EmailItem {
  name: React.ReactNode;
  /** Variant, size, dates. */
  description?: React.ReactNode;
  quantity?: number;
  /** Price of one, in major units (12.5 = €12.50). */
  unitPrice: number;
  /** Override the line amount (default quantity × unitPrice). */
  amount?: number;
  /** Absolute URL of a square thumbnail. */
  imageSrc?: string;
  imageAlt?: string;
}

export interface EmailItemsProps {
  items: readonly EmailItem[];
  /** ISO 4217 code. */
  currency: string;
  /** Override the locale (default: EmailLayout's or renderEmail's). */
  locale?: string;
  /** "Qty" in the line under each name. */
  quantityLabel?: string;
}

/** Line items: thumbnail, name, details, quantity × unit price, and the line amount. */
export function EmailItems({ items, currency, locale: localeProp, quantityLabel = "Qty" }: EmailItemsProps) {
  const { theme, dir, locale } = emailSettings();
  const p = theme.light;
  // An amount that isn't a number (NaN, ±Infinity) is never printed as money ("€NaN", "€∞"): it shows "—".
  // formatCurrency itself falls back for a currency or locale Intl can't read.
  const money = (n: number) => (Number.isFinite(n) ? formatCurrency(n, currency, localeProp ?? locale) : "—");
  return (
    <table {...presentation} width="100%" style={{ margin: "0 0 8px" }}>
      <tbody>
        {items.map((item, i) => {
          const rawQty = item.quantity ?? 1;
          // A quantity that can't be (NaN, Infinity, negative) shows "—", and so does the amount worked out from it.
          const qtyValid = Number.isFinite(rawQty) && rawQty >= 0;
          const qty = qtyValid ? String(rawQty) : "—";
          const amount = item.amount ?? (qtyValid ? rawQty * item.unitPrice : Number.NaN);
          const border = i > 0 ? `1px solid ${p.border}` : "none";
          return (
            <tr key={i}>
              {item.imageSrc ? (
                <td width={64} className={k.border} style={{ width: 64, padding: "12px 0", borderTop: border, verticalAlign: "top" }}>
                  <img src={imgSrc(item.imageSrc)} alt={item.imageAlt ?? ""} width={52} height={52} style={{ display: "block", width: 52, height: 52, borderRadius: 8, border: 0 }} />
                </td>
              ) : null}
              <td data-k="item-name" className={k.border} style={{ padding: "12px 0", borderTop: border, verticalAlign: "top", textAlign: start(dir) }}>
                <p className={k.fg} style={{ margin: 0, fontSize: 15, lineHeight: "22px", fontWeight: 600, color: p.foreground }}>{item.name}</p>
                {item.description ? <p className={k.muted} style={{ margin: 0, fontSize: 13, lineHeight: "19px", color: p.muted }}>{item.description}</p> : null}
                <p className={k.muted} style={{ margin: 0, fontSize: 13, lineHeight: "19px", color: p.muted }}>
                  {quantityLabel} {qty} × {money(item.unitPrice)}
                </p>
              </td>
              <td data-k="item-amount" className={`${k.fg} ${k.border}`} style={{ padding: dir === "rtl" ? "12px 12px 12px 0" : "12px 0 12px 12px", borderTop: border, verticalAlign: "top", textAlign: end(dir), whiteSpace: "nowrap", fontSize: 15, lineHeight: "22px", fontWeight: 600, color: p.foreground }}>
                {money(amount)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export interface EmailTotalsProps {
  currency: string;
  locale?: string;
  subtotal?: number;
  /** A positive number; shown as a deduction. */
  discount?: number;
  shipping?: number;
  tax?: number;
  total: number;
  /** Extra rows between subtotal and total ("Gift card", "Deposit paid"). Negative amounts are deductions. */
  extra?: readonly { label: React.ReactNode; amount: number }[];
  labels?: Partial<{ subtotal: string; discount: string; shipping: string; tax: string; total: string; free: string }>;
}

/** The money summary under EmailItems: subtotal, discount, shipping, tax and a bold total. */
export function EmailTotals({ currency, locale: localeProp, subtotal, discount, shipping, tax, total, extra = [], labels: labelsProp }: EmailTotalsProps) {
  const { theme, dir, locale } = emailSettings();
  const p = theme.light;
  const labels = { subtotal: "Subtotal", discount: "Discount", shipping: "Shipping", tax: "Tax", total: "Total", free: "Free", ...labelsProp };
  // An amount that isn't a number (NaN, ±Infinity) is never printed as money: it shows "—".
  const money = (n: number) => (Number.isFinite(n) ? formatCurrency(n, currency, localeProp ?? locale) : "—");
  const rows: { label: React.ReactNode; value: string }[] = [];
  if (subtotal !== undefined) rows.push({ label: labels.subtotal, value: money(subtotal) });
  if (discount) rows.push({ label: labels.discount, value: money(-Math.abs(discount)) });
  for (const e of extra) rows.push({ label: e.label, value: money(e.amount) });
  if (shipping !== undefined) rows.push({ label: labels.shipping, value: shipping === 0 ? labels.free : money(shipping) });
  if (tax !== undefined) rows.push({ label: labels.tax, value: money(tax) });
  const cell = { padding: "4px 0", fontSize: 14, lineHeight: "21px" } as const;
  return (
    <table {...presentation} width="100%" style={{ margin: "0 0 22px" }}>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            <td data-k="total-label" className={k.muted} style={{ ...cell, color: p.muted, textAlign: start(dir), paddingTop: i === 0 ? 12 : 4 }}>
              {row.label}
            </td>
            <td className={k.fg} style={{ ...cell, color: p.foreground, textAlign: end(dir), whiteSpace: "nowrap", paddingTop: i === 0 ? 12 : 4 }}>
              {row.value}
            </td>
          </tr>
        ))}
        <tr>
          <td data-k="total-label" className={`${k.fg} ${k.rule}`} style={{ padding: "12px 0 0", borderTop: `1px solid ${p.rule}`, fontSize: 16, lineHeight: "24px", fontWeight: 700, color: p.foreground, textAlign: start(dir) }}>
            {labels.total}
          </td>
          <td className={`${k.fg} ${k.rule}`} style={{ padding: "12px 0 0", borderTop: `1px solid ${p.rule}`, fontFamily: theme.fonts.display, fontSize: 20, lineHeight: "24px", fontWeight: 700, color: p.foreground, textAlign: end(dir), whiteSpace: "nowrap" }}>
            {money(total)}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export interface EmailAddressProps {
  /** "Ship to", "Billing address", "Where". */
  label?: React.ReactNode;
  name?: React.ReactNode;
  lines: readonly React.ReactNode[];
}

/** A postal address block, one line per row. */
export function EmailAddress({ label, name, lines }: EmailAddressProps) {
  const { theme } = emailSettings();
  const p = theme.light;
  return (
    <div style={{ margin: "0 0 18px" }}>
      {label ? <p className={k.muted} style={{ margin: "0 0 4px", fontSize: 13, lineHeight: "19px", color: p.muted }}>{label}</p> : null}
      <p data-k="address" className={k.fg} style={{ margin: 0, fontSize: 15, lineHeight: "22px", color: p.foreground, fontStyle: "normal" }}>
        {name ? <strong style={{ fontWeight: 600 }}>{name}</strong> : null}
        {lines.map((line, i) => (
          <React.Fragment key={i}>
            {name || i > 0 ? <br /> : null}
            {line}
          </React.Fragment>
        ))}
      </p>
    </div>
  );
}

export interface EmailProgressStep {
  label: string;
  /** "12 Dec", "Today, 14:10", "Expected Thursday". */
  detail?: React.ReactNode;
}

export interface EmailProgressProps {
  steps: readonly EmailProgressStep[];
  /** Index of the current step; earlier steps are done. Use steps.length when all are done. */
  current: number;
  /** Words for the states, also used in the plain text. */
  stateLabels?: Partial<{ done: string; current: string; upcoming: string }>;
}

/**
 * Where something is in a sequence (ordered, shipped, out for delivery,
 * delivered). A bar per step plus the label, with ✓ and ● marks and the
 * state in words, so it reads without colour or images.
 */
export function EmailProgress({ steps, current, stateLabels }: EmailProgressProps) {
  const { theme } = emailSettings();
  const p = theme.light;
  const words = { done: "Done", current: "Now", upcoming: "Next", ...stateLabels };
  const width = `${Math.floor(100 / Math.max(steps.length, 1))}%`;
  return (
    <table {...presentation} width="100%" style={{ margin: "0 0 22px", tableLayout: "fixed" }}>
      <tbody>
        <tr>
          {steps.map((_, i) => (
            <td key={i} width={width} style={{ padding: "0 3px" }}>
              <table {...presentation} width="100%">
                <tbody>
                  <tr>
                    <td
                      className={i <= current ? k.barDone : k.barTodo}
                      {...legacy({ bgcolor: i <= current ? p.foreground : p.rule })}
                      style={{ height: 6, fontSize: 0, lineHeight: "6px", borderRadius: 3, backgroundColor: i <= current ? p.foreground : p.rule }}
                    >
                      &nbsp;
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          ))}
        </tr>
        <tr>
          {steps.map((step, i) => {
            const state = i < current ? "done" : i === current ? "current" : "upcoming";
            return (
              <td key={i} data-k="step" width={width} style={{ padding: "10px 3px 0", verticalAlign: "top" }}>
                <p className={state === "upcoming" ? k.muted : k.fg} style={{ margin: 0, fontSize: 14, lineHeight: "20px", fontWeight: state === "current" ? 700 : 500, color: state === "upcoming" ? p.muted : p.foreground }}>
                  {state === "done" ? "✓ " : state === "current" ? "● " : ""}
                  {step.label}
                </p>
                <p className={k.muted} style={{ margin: 0, fontSize: 12, lineHeight: "17px", color: p.muted }}>
                  {step.detail ?? words[state]}
                </p>
              </td>
            );
          })}
        </tr>
      </tbody>
    </table>
  );
}

// ── Rendering ───────────────────────────────────────────────────────────

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", "#x27": "'" };

function decode(s: string) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) => {
    if (e[0] === "#") return String.fromCodePoint(e[1]?.toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const stripTags = (s: string) => s.replace(/<[^>]+>/g, "");

/**
 * The plain-text twin of an email's HTML: headings and paragraphs on their
 * own lines, links as "label (url)", buttons as "label: url", facts and
 * totals as "label: value", line items with their amount, lists with "-" or
 * "1.", progress steps one per line, rules as a dashed line.
 */
export function emailToText(html: string): string {
  let s = html
    .replace(/<head[\s\S]*?<\/head>/i, "")
    .replace(/<!--\[if mso\]>[\s\S]*?<!\[endif\]-->/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<div[^>]*data-k="preheader"[\s\S]*?<\/div>/, "")
    .replace(/<td[^>]*data-k="divider"[\s\S]*?<\/td>/g, "\n\n----------\n\n")
    .replace(/<td[^>]*data-k="spacer"[\s\S]*?<\/td>/g, "\n")
    .replace(/<td[^>]*data-k="bullet"[^>]*>[\s\S]*?<\/td>/g, "- ")
    .replace(/<td[^>]*data-k="ordinal"[^>]*>([\s\S]*?)<\/td>/g, "$1 ")
    .replace(/(<td[^>]*data-k="(?:fact|total)-label"[^>]*>[\s\S]*?)<\/td>/g, "$1: </td>")
    .replace(/<td[^>]*data-k="item-name"[^>]*>([\s\S]*?)<\/td>/g, (_m, inner: string) => inner.replace(/<\/p>\s*<p[^>]*>/g, " · ") + " … ")
    .replace(/<td[^>]*data-k="step"[^>]*>([\s\S]*?)<\/td>/g, (_m, inner: string) => `\n${inner.replace(/<\/p>\s*<p[^>]*>/g, " · ")}\n`)
    .replace(/<p[^>]*data-k="button-fallback"[\s\S]*?<\/p>/g, "")
    .replace(/<a\b(?=[^>]*class="k-btn)[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_m, h: string, l: string) => `\n${decode(stripTags(l)).trim()}: ${decode(h)}\n`)
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_m, h: string, l: string) => {
      const href = decode(h);
      const label = decode(stripTags(l.replace(/<img\b[^>]*\balt="([^"]*)"[^>]*>/g, "$1"))).trim();
      if (!label) return href;
      if (label === href || `mailto:${label}` === href) return label;
      return `${label} (${href})`;
    })
    .replace(/<img\b[^>]*\balt="([^"]*)"[^>]*>/g, "$1")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|h1|h2|h3|table)>/gi, "\n\n")
    .replace(/<\/(tr|div|li)>/gi, "\n")
    .replace(/<\/td>/gi, " ");
  s = decode(stripTags(s));
  return s
    .split("\n")
    .map((line) => line.replace(/[ \t ͏‌]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .concat("\n");
}

export interface RenderEmailOptions {
  /** Locale for money and numbers when EmailLayout sets none. */
  locale?: string;
  /** Theme overrides applied under EmailLayout's own. */
  theme?: EmailThemeOverride;
  dir?: "ltr" | "rtl";
  /** Inject a renderer (e.g. react-dom/server.edge) where the default import is not available. */
  renderToStaticMarkup?: (element: React.ReactElement) => string;
}

export interface RenderedEmail {
  html: string;
  text: string;
  /** From EmailLayout's subject, when set. */
  subject?: string;
  /** From EmailLayout's preheader, when set. */
  preheader?: string;
}

/**
 * Renders an email tree (an <EmailLayout>) to an HTML document and its
 * plain-text twin. Call it where React can render to a string: a route
 * handler, a server action, a job, a script or the browser. react-dom/server
 * is loaded on the first call, so importing this module never pulls it into
 * a React Server Component. Sending is your provider's job: pass html and
 * text to Resend, Postmark, SES, Nodemailer…
 */
export async function renderEmail(element: React.ReactElement, options: RenderEmailOptions = {}): Promise<RenderedEmail> {
  const render = options.renderToStaticMarkup ?? (await import("react-dom/server")).renderToStaticMarkup;
  const settings: Partial<EmailSettings> = {};
  if (options.locale) settings.locale = options.locale;
  if (options.dir) settings.dir = options.dir;
  if (options.theme) settings.theme = mergeTheme(defaultEmailTheme, options.theme);
  const previousScope = renderScope;
  renderScope = { ...settings };
  let rendered: string;
  try {
    rendered = render(element);
  } finally {
    renderScope = previousScope;
  }
  const markup = rendered.replace(/<kairos-raw>([\s\S]*?)<\/kairos-raw>/g, "$1");
  const text = emailToText(markup);
  const title = /<title data-k="subject">([\s\S]*?)<\/title>/.exec(markup)?.[1];
  const pre = /<div[^>]*data-k="preheader"[^>]*>([\s\S]*?)<\/div>/.exec(markup)?.[1];
  const preheader = pre ? decode(stripTags(pre)).replace(/[͏‌ ]+$/g, "").trim() : undefined;
  const html = `<!DOCTYPE html>${markup.replace(/ data-k="[^"]*"/g, "")}`;
  return { html, text, subject: title ? decode(title) || undefined : undefined, preheader: preheader || undefined };
}

