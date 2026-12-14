"use client";

import { SegmentedControl, SegmentedControlItem, Tabs, TabsContent, TabsList, TabsTrigger } from "@kairos-ds/ui";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { EmailBlock } from "../../_demos/blocks";
import { CodeBlock } from "../../_components/preview";

const devices = {
  desktop: { width: 1280, label: "Desktop", icon: <Monitor strokeWidth={1.75} aria-hidden="true" /> },
  tablet: { width: 768, label: "Tablet", icon: <Tablet strokeWidth={1.75} aria-hidden="true" /> },
  phone: { width: 390, label: "Phone", icon: <Smartphone strokeWidth={1.75} aria-hidden="true" /> },
} as const;
type Device = keyof typeof devices;

/**
 * The block in an iframe at a real device width, so its breakpoints fire as
 * they would on that screen. Wider than the column, it is scaled down to fit;
 * the frame grows with the block, so nothing scrolls sideways.
 */
function DeviceFrame({ src, title, device }: { src: string; title: string; device: Device }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [available, setAvailable] = useState(0);
  const [height, setHeight] = useState(720);
  const [loaded, setLoaded] = useState(false);
  const observer = useRef<ResizeObserver | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setAvailable(entry!.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => observer.current?.disconnect(), []);

  const measure = useCallback(() => {
    observer.current?.disconnect();
    const doc = frame.current?.contentDocument;
    const content = doc?.querySelector<HTMLElement>("[data-slot=block-embed]");
    if (!content) return;
    const update = () => setHeight(Math.min(12000, Math.max(320, Math.ceil(content.getBoundingClientRect().height))));
    update();
    observer.current = new ResizeObserver(update);
    observer.current.observe(content);
    setLoaded(true);
  }, []);

  const width = devices[device].width;
  const scale = available ? Math.min(1, available / width) : 1;

  return (
    <div ref={box} className="w-full min-w-0">
      {available ? (
        <div
          data-slot="block-frame"
          data-device={device}
          className="relative mx-auto overflow-hidden rounded-2xl border border-border bg-background shadow-sm motion-layout"
          style={{ width: width * scale, height: height * scale }}
        >
          <iframe
            ref={frame}
            src={src}
            title={title}
            onLoad={measure}
            aria-busy={!loaded}
            className="absolute top-0 left-0 origin-top-left border-0"
            style={{ width, height, transform: scale < 1 ? `scale(${scale})` : undefined }}
          />
        </div>
      ) : (
        <div className="h-[45rem] rounded-2xl border border-border bg-background" aria-busy="true" />
      )}
    </div>
  );
}

const toolButton =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-input px-3 text-body-sm font-semibold transition-colors motion-hover focus-ring hover:border-foreground [&_svg]:size-4";

export function BlockPreview({
  slug,
  title,
  kind,
  code,
  embed,
  extra,
}: {
  slug: string;
  title: string;
  kind: "page" | "email";
  code: string | null;
  embed: string;
  /** Rendered after the code (source link). */
  extra?: ReactNode;
}) {
  const [device, setDevice] = useState<Device>("desktop");
  const picked = useRef(false);

  // Start on the device closest to the screen in use; after that, the reader decides.
  useEffect(() => {
    if (picked.current) return;
    if (window.innerWidth < 640) setDevice("phone");
    else if (window.innerWidth < 1100) setDevice("tablet");
  }, []);

  return (
    <Tabs defaultValue="preview" className="gap-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <TabsList aria-label={`${title} block`}>
          <TabsTrigger value="preview">Preview</TabsTrigger>
          {code ? <TabsTrigger value="code">Code</TabsTrigger> : null}
        </TabsList>
        {kind === "page" ? (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <SegmentedControl
              size="md"
              aria-label="Preview width"
              value={device}
              onValueChange={(v) => {
                picked.current = true;
                setDevice(v as Device);
              }}
            >
              {(Object.keys(devices) as Device[]).map((d) => (
                <SegmentedControlItem key={d} value={d} aria-label={`${devices[d].label}, ${devices[d].width}px`}>
                  {devices[d].icon}
                  <span className="max-sm:sr-only">{devices[d].label}</span>
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <a href={embed} target="_blank" rel="noopener" className={toolButton}>
              Open<span className="sr-only"> {title} on its own page</span>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 3h4v4M13 3 7.5 8.5M11 9.5V13H3V5h3.5" />
              </svg>
            </a>
          </div>
        ) : null}
      </div>
      <TabsContent value="preview" className="mt-4">
        {kind === "page" ? (
          <div className="rounded-3xl border border-border bg-card p-2 sm:p-4">
            <DeviceFrame src={embed} title={`${title}, live preview`} device={device} />
          </div>
        ) : (
          <EmailBlock slug={slug} />
        )}
      </TabsContent>
      {code ? (
        <TabsContent value="code" className="mt-4 grid gap-3">
          <div className="[&_pre]:max-h-[40rem]">
            <CodeBlock code={code} label={`Copy the ${title} code`} />
          </div>
          {extra}
        </TabsContent>
      ) : null}
    </Tabs>
  );
}
