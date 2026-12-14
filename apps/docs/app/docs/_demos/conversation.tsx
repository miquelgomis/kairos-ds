"use client";

import type { ComponentType } from "react";

/** slug → demo for the conversation area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {};
