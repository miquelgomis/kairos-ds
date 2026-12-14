"use client";

import { EmailPreview, renderEmail, type RenderedEmail } from "@kairos-ds/ui";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { blocks as account } from "./account";
import { blocks as booking } from "./booking";
import { blocks as directory } from "./directory";
import { blocks as formsAdmin } from "./forms-admin";
import { blocks as editor } from "./editor";
import { emailTemplates } from "./email-templates";
import { blocks as search } from "./search";
import { blocks as status } from "./status";

/**
 * Live demos for /docs/blocks, keyed by the slugs in lib/blocks.ts. Area files
 * key some blocks with a `block-` prefix (it keeps them apart from component
 * slugs in their demo maps); the public slug drops it.
 */
export const pageBlocks: Record<string, ComponentType> = Object.fromEntries(
  Object.entries({ ...account, ...booking, ...directory, ...search, ...formsAdmin, ...editor, ...status }).map(([k, v]) => [k.replace(/^block-/, ""), v.Demo]),
);

/** Email blocks are `email-<template key>`. */
export const emailKey = (slug: string) => slug.replace(/^email-/, "");

function useRenderedEmail(key: string) {
  const [out, setOut] = useState<(RenderedEmail & { key: string }) | null>(null);
  useEffect(() => {
    const t = emailTemplates[key];
    if (!t) return;
    let live = true;
    renderEmail(t.render()).then((r) => live && setOut({ key, ...r }));
    return () => {
      live = false;
    };
  }, [key]);
  return out?.key === key ? out : null;
}

const placeholder = <div className="h-[36rem] w-full rounded-2xl border border-border bg-card" aria-busy="true" />;

/** An email template in EmailPreview: width, colour scheme, plain text and the size check. */
export function EmailBlock({ slug }: { slug: string }) {
  const key = emailKey(slug);
  const rendered = useRenderedEmail(key);
  const t = emailTemplates[key];
  if (!t) return null;
  if (!rendered) return placeholder;
  return (
    <EmailPreview
      className="w-full"
      html={rendered.html}
      text={rendered.text}
      subject={rendered.subject}
      from="hello@example.com"
      preheader={rendered.preheader}
      frameTitle={`${t.label} email`}
      // Rendered after an effect, so reading the window here cannot cause a hydration mismatch.
      defaultWidth={window.innerWidth < 720 ? "mobile" : "desktop"}
    />
  );
}

/** The email alone, as an inbox would show it: for thumbnails and the full-screen view. */
export function BareEmail({ slug }: { slug: string }) {
  const rendered = useRenderedEmail(emailKey(slug));
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(800);
  if (!rendered) return <div className="h-dvh" aria-busy="true" />;
  return (
    <iframe
      ref={ref}
      title={rendered.subject ?? "Email"}
      srcDoc={rendered.html}
      onLoad={() => {
        const doc = ref.current?.contentDocument;
        if (doc?.documentElement) setHeight(doc.documentElement.scrollHeight);
      }}
      style={{ height }}
      className="block w-full border-0"
    />
  );
}
