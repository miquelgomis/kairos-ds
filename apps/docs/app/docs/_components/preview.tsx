"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger, useHydrated } from "@kairos-ds/ui";
import { Fragment, useState, type ReactNode } from "react";
import { CopyButton } from "../../_components/copy-button";

/**
 * A live example and its code. Timed examples replay from the start.
 * `clientOnly` examples read today's date or the browser's time zone: the page
 * is prerendered at build time, so they render after hydration instead.
 */
export function Preview({ children, code, timed = false, clientOnly = false, label }: { children: ReactNode; code: string; timed?: boolean; clientOnly?: boolean; label: string }) {
  const [run, setRun] = useState(0);
  const hydrated = useHydrated();
  return (
    <Tabs defaultValue="preview" className="gap-0">
      <div className="flex items-end justify-between gap-4">
        <TabsList aria-label={`${label} example`}>
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="code">Code</TabsTrigger>
        </TabsList>
        {timed ? (
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            className="mb-2 inline-flex h-8 items-center gap-1.5 rounded-full border border-input px-3 text-body-sm font-semibold pressable focus-ring hover:border-foreground"
          >
            <span aria-hidden="true">↺</span> Replay
          </button>
        ) : null}
      </div>
      <TabsContent value="preview" className="mt-4">
        <div className="flex min-h-64 items-center justify-center rounded-3xl border border-border bg-card px-5 py-10 sm:px-10">
          <div data-preview-stage="" className="w-full min-w-0 [&>*]:mx-auto">
            {clientOnly && !hydrated ? null : <Fragment key={run}>{children}</Fragment>}
          </div>
        </div>
      </TabsContent>
      <TabsContent value="code" className="mt-4">
        <CodeBlock code={code} />
      </TabsContent>
    </Tabs>
  );
}

export function CodeBlock({ code, label = "Copy code" }: { code: string; label?: string }) {
  return (
    <div className="group relative rounded-2xl bg-ink text-ink-foreground">
      <pre tabIndex={0} className="overflow-x-auto rounded-2xl p-5 pr-24 font-mono text-code focus-ring">
        <code>{code}</code>
      </pre>
      <CopyButton value={code} label={label} className="absolute top-3 right-3" />
    </div>
  );
}
