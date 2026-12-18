"use client";

import * as React from "react";
import { defaultStatusPageLabels, mergeStatusLabels, statusPageLabelsEs, type StatusPageLabels, type StatusPageLabelsInput } from "../lib/status-page.ts";

const StatusPageLabelsContext = React.createContext<StatusPageLabels>(defaultStatusPageLabels);

/** The copy sets that ship with Kairos, by name. A name crosses from a Server Component; label functions can't. */
export type StatusPageLabelsPreset = "en" | "es";

const presets: Record<StatusPageLabelsPreset, StatusPageLabels> = { en: defaultStatusPageLabels, es: statusPageLabelsEs };

/**
 * Sets the copy for every status component below it. Partial sets merge over English.
 * From a Server Component pass a shipped set by name (`labels="es"`): sets with functions
 * (statusPageLabelsEs) can only be passed from a client component.
 */
export function StatusPageProvider({ labels, children }: { labels?: StatusPageLabelsInput | StatusPageLabelsPreset; children?: React.ReactNode }) {
  const value = React.useMemo(
    () => (typeof labels === "string" ? (presets[labels] ?? defaultStatusPageLabels) : mergeStatusLabels(defaultStatusPageLabels, labels)),
    [labels],
  );
  return <StatusPageLabelsContext value={value}>{children}</StatusPageLabelsContext>;
}

/** The nearest StatusPageProvider's copy, with per-component overrides merged on top. */
export function useStatusPageLabels(override?: StatusPageLabelsInput): StatusPageLabels {
  const ctx = React.useContext(StatusPageLabelsContext);
  return React.useMemo(() => mergeStatusLabels(ctx, override), [ctx, override]);
}

