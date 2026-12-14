"use client";

import * as React from "react";
import { defaultStatusPageLabels, mergeStatusLabels, type StatusPageLabels, type StatusPageLabelsInput } from "../lib/status-page.ts";

const StatusPageLabelsContext = React.createContext<StatusPageLabels>(defaultStatusPageLabels);

/** Sets the copy for every status component below it. Partial sets merge over English. */
export function StatusPageProvider({ labels, children }: { labels?: StatusPageLabelsInput; children?: React.ReactNode }) {
  const value = React.useMemo(() => mergeStatusLabels(defaultStatusPageLabels, labels), [labels]);
  return <StatusPageLabelsContext value={value}>{children}</StatusPageLabelsContext>;
}

/** The nearest StatusPageProvider's copy, with per-component overrides merged on top. */
export function useStatusPageLabels(override?: StatusPageLabelsInput): StatusPageLabels {
  const ctx = React.useContext(StatusPageLabelsContext);
  return React.useMemo(() => mergeStatusLabels(ctx, override), [ctx, override]);
}

