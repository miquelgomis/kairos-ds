"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { checkEmail, GMAIL_CLIP_BYTES } from "../lib/email-check.ts";
import { formatBytes } from "../lib/format.ts";
import { CircleCheckIcon, MonitorIcon, OctagonAlertIcon, PhoneIcon, TriangleAlertIcon } from "../lib/icons.tsx";
import { raisedSurface } from "../lib/surface.ts";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.tsx";

export interface EmailPreviewProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The rendered email (renderEmail().html). */
  html: string;
  /** The plain-text twin (renderEmail().text). */
  text?: string;
  subject?: React.ReactNode;
  from?: React.ReactNode;
  /** Shown like an inbox would, under the subject. */
  preheader?: React.ReactNode;
  defaultWidth?: "desktop" | "mobile";
  /** "forced" simulates clients that invert a light email on their own (Gmail apps, Outlook mobile). */
  defaultScheme?: EmailPreviewScheme;
  /** Run checkEmail and show its result with the size. Default true. */
  check?: boolean;
  /** Accessible title of the frame. */
  frameTitle?: string;
}

const widths = { desktop: 640, mobile: 375 } as const;

export type EmailPreviewScheme = "light" | "dark" | "forced";

/** A rough stand-in for forced dark mode: invert lightness, keep hues, and turn images back. */
const FORCED_DARK = "<style>html{filter:invert(1) hue-rotate(180deg)}img{filter:invert(1) hue-rotate(180deg)}</style>";

/**
 * Forces the email's colour scheme inside the frame: the dark rules sit in a
 * prefers-color-scheme query, so it is switched on (all) or off (not all).
 */
export function forceEmailScheme(html: string, scheme: EmailPreviewScheme): string {
  const out = html.replace(/@media \(prefers-color-scheme:\s*dark\)/g, scheme === "dark" ? "@media all" : "@media not all");
  return scheme === "forced" ? out.replace(/<\/head>/i, `${FORCED_DARK}</head>`) : out;
}

/**
 * An admin preview of an email: the real HTML in a sandboxed frame at
 * desktop or phone width, light or dark, next to the plain-text twin and the
 * source. Links open in a new tab; scripts never run.
 */
export function EmailPreview({
  html,
  text,
  subject,
  from,
  preheader,
  defaultWidth = "desktop",
  defaultScheme = "light",
  frameTitle = "Email preview",
  check = true,
  className,
  ...props
}: EmailPreviewProps) {
  const [width, setWidth] = React.useState<"desktop" | "mobile">(defaultWidth);
  const [scheme, setScheme] = React.useState<EmailPreviewScheme>(defaultScheme);
  const report = React.useMemo(() => (check ? checkEmail(html) : null), [html, check]);
  const [height, setHeight] = React.useState(480);
  const frameRef = React.useRef<HTMLIFrameElement>(null);

  const srcDoc = React.useMemo(
    () => forceEmailScheme(html, scheme).replace(/<head>/i, '<head><base target="_blank">'),
    [html, scheme],
  );

  const measure = React.useCallback(() => {
    const doc = frameRef.current?.contentDocument;
    if (doc?.documentElement) setHeight(Math.max(240, doc.documentElement.scrollHeight));
  }, []);

  React.useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const doc = frame.contentDocument;
    if (!doc?.documentElement || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(doc.documentElement);
    return () => observer.disconnect();
  }, [srcDoc, width, measure]);

  return (
    <div data-slot="email-preview" data-width={width} data-scheme={scheme} className={cn(raisedSurface, "grid min-w-0 overflow-hidden", className)} {...props}>
      {subject || from || preheader ? (
        <div data-slot="email-preview-envelope" className="grid gap-0.5 border-b border-border px-5 py-4 text-body-sm">
          {from ? <p className="text-muted-foreground">{from}</p> : null}
          {subject ? <p className="font-display text-heading-4 text-foreground break-words">{subject}</p> : null}
          {preheader ? <p className="truncate text-muted-foreground">{preheader}</p> : null}
        </div>
      ) : null}
      <Tabs defaultValue="preview" className="min-w-0 gap-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <TabsList aria-label="View">
            <TabsTrigger value="preview">Preview</TabsTrigger>
            {text !== undefined ? <TabsTrigger value="text">Plain text</TabsTrigger> : null}
            <TabsTrigger value="html">HTML</TabsTrigger>
          </TabsList>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl size="sm" aria-label="Width" value={width} onValueChange={(v) => setWidth(v as "desktop" | "mobile")}>
              <SegmentedControlItem value="desktop" aria-label="Desktop width">
                <MonitorIcon aria-hidden />
              </SegmentedControlItem>
              <SegmentedControlItem value="mobile" aria-label="Phone width">
                <PhoneIcon aria-hidden />
              </SegmentedControlItem>
            </SegmentedControl>
            <SegmentedControl size="sm" aria-label="Colour scheme" value={scheme} onValueChange={(v) => setScheme(v as EmailPreviewScheme)}>
              <SegmentedControlItem value="light">Light</SegmentedControlItem>
              <SegmentedControlItem value="dark">Dark</SegmentedControlItem>
              <SegmentedControlItem value="forced" title="Simulates clients that invert colours on their own">
                Forced dark
              </SegmentedControlItem>
            </SegmentedControl>
          </div>
        </div>
        <TabsContent value="preview" className="mt-0 overflow-x-auto bg-foreground/5 p-4">
          <iframe
            ref={frameRef}
            data-slot="email-preview-frame"
            title={frameTitle}
            srcDoc={srcDoc}
            sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            onLoad={measure}
            className="mx-auto block max-w-none shrink-0 rounded-lg border border-border bg-background transition-[width] motion-layout"
            style={{ width: widths[width], maxWidth: width === "mobile" ? "100%" : undefined, height }}
          />
        </TabsContent>
        {text !== undefined ? (
          <TabsContent value="text" className="mt-0 p-4">
            <pre data-slot="email-preview-text" className="max-h-[32rem] overflow-auto rounded-lg bg-ink p-4 font-mono text-code whitespace-pre-wrap break-words text-ink-foreground" tabIndex={0}>
              {text}
            </pre>
          </TabsContent>
        ) : null}
        <TabsContent value="html" className="mt-0 p-4">
          <pre data-slot="email-preview-source" className="max-h-[32rem] overflow-auto rounded-lg bg-ink p-4 font-mono text-code whitespace-pre-wrap break-all text-ink-foreground" tabIndex={0}>
            {html}
          </pre>
        </TabsContent>
      </Tabs>
      {report ? (
        <div data-slot="email-preview-check" data-status={report.ok ? (report.issues.length ? "warning" : "ok") : "error"} className="grid gap-2 border-t border-border px-5 py-3 text-body-sm">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 text-foreground [&_svg]:size-4">
              {report.ok ? <CircleCheckIcon aria-hidden /> : <OctagonAlertIcon aria-hidden />}
              {report.issues.length === 0 ? "No issues found" : `${report.issues.length} ${report.issues.length === 1 ? "issue" : "issues"}`}
            </span>
            <span className="tabular-nums">
              {formatBytes(report.bytes)} of {formatBytes(GMAIL_CLIP_BYTES)} before Gmail clips
            </span>
          </p>
          {report.issues.length ? (
            <ul className="grid gap-1">
              {report.issues.map((issue, i) => (
                <li key={i} className="flex gap-2 text-foreground [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
                  {issue.severity === "error" ? <OctagonAlertIcon aria-hidden className="text-destructive" /> : <TriangleAlertIcon aria-hidden />}
                  <span>
                    <span className="font-semibold">{issue.severity === "error" ? "Error" : "Warning"}:</span> {issue.message}
                    {issue.excerpt ? <code className="ms-1 rounded-xs bg-foreground/10 px-1 font-mono text-caption break-all">{issue.excerpt}</code> : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
