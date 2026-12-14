"use client";

import type { ComponentType } from "react";
import { useEffect, useState } from "react";
import { EmailPreview, renderEmail, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, type RenderedEmail } from "@kairos-ds/ui";
import { Mail } from "lucide-react";
import { emailTemplates } from "./email-templates";

function useRendered(key: string) {
  const [out, setOut] = useState<(RenderedEmail & { key: string }) | null>(null);
  useEffect(() => {
    let live = true;
    renderEmail(emailTemplates[key]!.render()).then((r) => live && setOut({ key, ...r }));
    return () => {
      live = false;
    };
  }, [key]);
  return out?.key === key ? out : null;
}

const placeholder = <div className="h-96 w-full rounded-2xl border border-border bg-card" aria-busy="true" />;

function EmailKitDemo() {
  const [key, setKey] = useState("order-receipt");
  const rendered = useRendered(key);
  return (
    <div className="grid w-full min-w-0 gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={key} onValueChange={setKey}>
          <SelectTrigger aria-label="Template" className="w-72 max-w-full" startIcon={<Mail strokeWidth={1.75} />}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(emailTemplates).map(([k, t]) => (
              <SelectItem key={k} value={k}>
                {t.label} · {t.domain}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-body-sm text-muted-foreground">{Object.keys(emailTemplates).length} templates, all fictional brands.</p>
      </div>
      {rendered ? (
        <EmailPreview
          html={rendered.html}
          text={rendered.text}
          subject={rendered.subject}
          from="hello@example.com"
          preheader={rendered.preheader}
        />
      ) : (
        placeholder
      )}
    </div>
  );
}

function EmailPreviewDemo() {
  const rendered = useRendered("newsletter");
  if (!rendered) return placeholder;
  return (
    <EmailPreview
      className="w-full"
      html={rendered.html}
      text={rendered.text}
      subject={rendered.subject}
      from="The Slow Kitchen <letters@slowkitchen.example>"
      preheader={rendered.preheader}
      defaultWidth="mobile"
      defaultScheme="dark"
    />
  );
}

export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "email-kit": { Demo: EmailKitDemo },
  "email-preview": { Demo: EmailPreviewDemo },
};
