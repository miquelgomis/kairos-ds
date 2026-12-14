"use client";

import type { ComponentType } from "react";

/** slug → demo for the data-display area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {};
