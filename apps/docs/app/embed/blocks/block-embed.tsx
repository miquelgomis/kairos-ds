"use client";

import { useEffect, useState } from "react";
import { applyDisplay, STORAGE_KEY } from "../../_components/display-settings";
import { BareEmail, pageBlocks } from "../../docs/_demos/blocks";

const synced = ["data-theme", "data-intensity", "data-motion"] as const;

/**
 * Follows the docs page's theme, intensity and motion: from the parent page
 * when framed (same origin), from the saved setting when opened on its own.
 */
function useDisplaySync() {
  useEffect(() => {
    const root = document.documentElement;
    let parent: HTMLElement | null = null;
    try {
      if (window.parent !== window) parent = window.parent.document.documentElement;
    } catch {
      parent = null;
    }
    if (parent) {
      const from = parent;
      const copy = () => {
        for (const name of synced) {
          const v = from.getAttribute(name);
          if (v === null) root.removeAttribute(name);
          else root.setAttribute(name, v);
        }
      };
      copy();
      const observer = new MutationObserver(copy);
      observer.observe(from, { attributes: true, attributeFilter: [...synced] });
      return () => observer.disconnect();
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        applyDisplay({ theme: "dark", motion: "system", intensity: "subtle", ...JSON.parse(e.newValue) });
      } catch {}
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
}

/**
 * Blocks render on the client only. Several demos build their sample data from
 * the current time (status history, trips, holds), which would differ between a
 * build-time render and the reader's clock; the frame is never what a crawler reads.
 */
export function BlockEmbed({ slug, kind }: { slug: string; kind: "page" | "email" }) {
  useDisplaySync();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (kind === "email") {
    return (
      <div data-slot="block-embed" className="bg-background">
        <BareEmail slug={slug} />
      </div>
    );
  }
  const Demo = pageBlocks[slug];
  return (
    <div data-slot="block-embed" className="px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto w-full max-w-[80rem] [&>*]:mx-auto">{Demo && mounted ? <Demo /> : null}</div>
    </div>
  );
}
