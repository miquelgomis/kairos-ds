import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Change review",
  slug: "change-review",
  kind: "agent",
  group: "Trust & control",
  summary: "A multi-file change set reviewed hunk by hunk: file list with +/− counts, accept or reject per change, accept all / reject all, and apply only what was accepted.",
  use: [
    "Before an agent writes several files",
    "Partial acceptance of a large refactor",
  ],
  avoid: [
    "A single small diff with a yes/no: Approval with a DiffView",
    "Read-only display of a diff: DiffView",
  ],
  parts: [
    { name: "ChangeReview", slot: "change-review", description: "Section labelled by the title; data-status reviewing|applied." },
    { name: "ChangeReview (part)", slot: "change-review-header", description: "Title, summary, accept all / reject all." },
    { name: "ChangeReview (part)", slot: "change-review-summary", description: "Files, +/− totals and accepted count." },
    { name: "ChangeReview (part)", slot: "change-review-files", description: "Navigation listing changed files with per-hunk progress." },
    { name: "ChangeReview (part)", slot: "change-review-file", description: "File button; aria-current on the open one; data-state reviewed|open." },
    { name: "ChangeReview (part)", slot: "change-review-hunks", description: "Hunks of the selected file." },
    { name: "ChangeReview (part)", slot: "change-review-hunk", description: "Group per hunk with Accept / Reject toggles and a DiffView; data-decision." },
    { name: "ChangeReview (part)", slot: "change-review-footer", description: "Apply button and the undecided note." },
    { name: "ChangeReview (part)", slot: "change-review-apply", description: "Primary button: \"Apply 5 of 7 changes\"." },
    { name: "ChangeReview (part)", slot: "change-review-record", description: "After applying: what was applied." },
  ],
  variants: [{ name: "status", values: ["reviewing", "applied"], default: "reviewing" }],
  props: [
    { name: "labels", type: "Partial<ChangeReviewLabels>", description: "Every string, for translation: title, counts (applied, fileCount, acceptedCount… with fmt for locale digits), change kinds, hunk names, Accept/Reject, the apply button and keysHint(a, r). Defaults in defaultChangeReviewLabels." },
    { name: "files", type: "{ path: string; diff: string; change?: \"modified\" | \"added\" | \"deleted\" | \"renamed\"; previousPath?: string }[]", description: "Unified diff per file; each @@ header starts a hunk." },
    { name: "decisions / defaultDecisions / onDecisionsChange", type: "Record<string, \"accepted\" | \"rejected\">", description: "Keyed `${path}#${hunkIndex}`." },
    { name: "onApply", type: "(decisions) => void", description: "Apply accepted hunks; undecided ones are left out." },
    { name: "status", type: "\"reviewing\" | \"applied\"", default: "\"reviewing\"", description: "Applied renders a record." },
    { name: "title", type: "ReactNode", default: "\"Proposed changes\"", description: "Heading." },
  ],
  states: ["data-status=reviewing|applied", "change-review-hunk: data-decision=accepted|rejected|undecided", "change-review-file: data-state=reviewed|open"],
  tokens: ["foreground", "background", "card", "input", "muted-foreground", "highlight", "highlight-foreground", "success", "success-foreground", "destructive", "primary", "accent", "ring", "font-display", "font-mono", "text-heading-4", "text-caption"],
  motion: ["morph", "layout", "press", "hover"],
  accessibility: {
    role: "region with navigation and one group per hunk",
    keyboard: [
      { keys: "Tab", action: "Files, then each hunk's Accept and Reject" },
      { keys: "A / R (inside a hunk)", action: "Accept / reject that hunk; again to clear" },
      { keys: "Enter / Space", action: "Toggle the focused decision" },
    ],
    notes: [
      "Decisions are toggle buttons (aria-pressed); additions and removals are marked by DiffView without colour.",
      "Each file button reads its change kind and how many hunks are reviewed.",
      "Built on parseUnifiedDiff and DiffView; splitHunks is exported (server-safe, from lib/diff). A whole git patch works: headers before the first @@ are not a hunk, and a file with no lines (empty, binary) has no hunks.",
      "Alignment and margins use logical sides, so the review mirrors in RTL.",
    ],
  },
  registryDependencies: ["utils", "icons", "status", "announce", "button", "diff-view", "diff"],
  dependencies: [],
  example: `<ChangeReview files={[{ path: "src/session.ts", diff: patch }]} onApply={(decisions) => apply(decisions)} />`,
});
