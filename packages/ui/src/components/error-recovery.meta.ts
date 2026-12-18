import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Error recovery",
  slug: "error-recovery",
  kind: "agent",
  group: "Trust & control",
  summary: "An agent failure told honestly: what broke, why as far as it can tell, what it already tried, and the ways forward — try again, try differently, or hand over to the person.",
  use: [
    "A run that stopped and cannot continue without a person",
    "Repeated tool failures after automatic retries",
  ],
  avoid: [
    "Transient errors the agent recovers from itself: show them in the run, not here",
    "Form validation: use FieldError",
  ],
  parts: [
    { name: "ErrorRecovery", slot: "error-recovery", description: "Region labelled by the title, described by the cause; data-status." },
    { name: "ErrorRecoveryHeader", slot: "error-recovery-header", description: "\"Stopped · needs you\" overline." },
    { name: "ErrorRecoveryTitle", slot: "error-recovery-title", description: "What failed, as a display title." },
    { name: "ErrorRecoveryCause", slot: "error-recovery-cause", description: "Explanation plus the raw error in mono on a destructive tint." },
    { name: "ErrorRecoveryAttempts", slot: "error-recovery-attempts", description: "\"Already tried\" as a StepList with durations." },
    { name: "ErrorRecoveryActions", slot: "error-recovery-actions", description: "Shown only while failed." },
    { name: "ErrorRecoveryRetry", slot: "error-recovery-retry", description: "Primary: try the same again." },
    { name: "ErrorRecoveryRetryWithChanges", slot: "error-recovery-retry-with-changes", description: "Opens an inline instruction field." },
    { name: "ErrorRecoveryHandover", slot: "error-recovery-handover", description: "Ghost: the person takes over." },
  ],
  variants: [{ name: "status", values: ["failed", "retrying", "resolved", "handed-over"], default: "failed" }],
  props: [
    { name: "labels", type: "Partial<ErrorRecoveryLabels>", description: "On ErrorRecovery; parts read them. Every string, for translation: announce(title), status overlines, alreadyTried(n, fmt), duration(ms), and the retry, try-differently, instruction field, cancel and handover words. Children and placeholder still win. Defaults in defaultErrorRecoveryLabels." },
    { name: "status", type: "\"failed\" | \"retrying\" | \"resolved\" | \"handed-over\"", default: "\"failed\"", description: "Failed spends the attention budget; the rest collapse to a record." },
    { name: "announceFailure", type: "boolean", default: "true", description: "Announce \"Stopped: <title>\" when it appears." },
    { name: "error", type: "ReactNode", description: "ErrorRecoveryCause: raw error text." },
    { name: "attempts", type: "{ label; status?; duration?; detail? }[]", description: "ErrorRecoveryAttempts: what was tried." },
    { name: "onSubmit", type: "(instruction: string) => void", description: "ErrorRecoveryRetryWithChanges: called with the new instruction." },
  ],
  states: ["data-status=failed|retrying|resolved|handed-over"],
  tokens: ["destructive", "card", "border", "input", "muted-foreground", "primary", "ring", "font-display", "font-mono", "text-heading-3", "text-overline", "text-label"],
  motion: ["snap-in", "morph", "enter-content"],
  accessibility: {
    role: "region labelled by the title and described by the cause",
    keyboard: [
      { keys: "Tab", action: "Try again, Try differently, hand over" },
      { keys: "Enter (instruction)", action: "Retry with the instruction" },
      { keys: "Escape (instruction)", action: "Close the field; focus returns to Try differently" },
    ],
    notes: [
      "aria-describedby points at ErrorRecoveryCause only while it is mounted and shown (it hides once resolved). Submitting the instruction returns focus to Try differently, as Escape and Cancel do.",
      "Announced once, politely; never takes focus by itself.",
      "Say when the cause is a guess. Never blame the person.",
    ],
  },
  registryDependencies: ["utils", "status", "time", "announce", "button", "step-list"],
  dependencies: [],
  example: `<ErrorRecovery>\n  <ErrorRecoveryHeader />\n  <ErrorRecoveryTitle>The payment page did not load</ErrorRecoveryTitle>\n  <ErrorRecoveryCause error="ETIMEDOUT shop.example.com:443">The store timed out three times. It may be down.</ErrorRecoveryCause>\n  <ErrorRecoveryAttempts attempts={[{ label: "Reloaded the page", duration: 30000 }]} />\n  <ErrorRecoveryActions>\n    <ErrorRecoveryRetry onClick={retry} />\n    <ErrorRecoveryRetryWithChanges onSubmit={retryWith} />\n    <ErrorRecoveryHandover onClick={handOver} />\n  </ErrorRecoveryActions>\n</ErrorRecovery>`,
});
