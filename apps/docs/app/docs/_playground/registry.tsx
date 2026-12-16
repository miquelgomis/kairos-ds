"use client";

import { account } from "./entries/account";
import { agent } from "./entries/agent";
import { commerce } from "./entries/commerce";
import { core } from "./entries/core";
import { data } from "./entries/data";
import { editor } from "./entries/editor";
import { feedback } from "./entries/feedback";
import { inputs } from "./entries/inputs";
import { layout } from "./entries/layout";
import { marketing } from "./entries/marketing";
import type { PlaygroundEntry } from "./types";

export type { Control, ManifestProps, PlaygroundEntry, Value } from "./types";

/**
 * Components with a playground, one file per area under entries/. Controls come from the manifest (see controlsFor in
 * playground.tsx); an entry adds what a stage needs: how to draw it, sample content, and the props to leave out.
 */
export const playgrounds: Record<string, PlaygroundEntry> = { ...core, ...inputs, ...data, ...layout, ...account, ...commerce, ...marketing, ...feedback, ...editor, ...agent };
