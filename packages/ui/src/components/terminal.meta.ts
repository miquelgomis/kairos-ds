import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Terminal",
  slug: "terminal",
  kind: "agent",
  group: "Execution",
  summary: "Command output as the agent saw it: the command, streaming lines, exit code and elapsed time. Long output folds to its tail.",
  use: [
    "Showing a shell command an agent ran, live or after the fact",
    "Build, test and install logs inside a run",
  ],
  avoid: [
    "Source code: use a code block or DiffView",
    "An interactive shell: this is read-only output",
    "A one-line tool result: use ToolCall",
  ],
  parts: [
    { name: "Terminal", slot: "terminal", description: "figure; data-status running|success|error|cancelled." },
    { name: "Terminal (part)", slot: "terminal-header", description: "figcaption: cwd, prompt, command, status, exit code, time, copy." },
    { name: "Terminal (part)", slot: "terminal-command", description: "The command as typed." },
    { name: "Terminal (part)", slot: "terminal-exit", description: "\"running\", \"exit 0\", \"exit 1\" or \"stopped\"." },
    { name: "Terminal (part)", slot: "terminal-copy", description: "Copies the command and plain output (ANSI stripped)." },
    { name: "Terminal (part)", slot: "terminal-toggle", description: "Shows earlier lines / folds back to the tail." },
    { name: "Terminal (part)", slot: "terminal-output", description: "Focusable, scrollable role=log (aria-live off); sticks to the bottom while streaming." },
    { name: "Terminal (part)", slot: "terminal-line", description: "One line; data-level default|muted|info|success|warning|error." },
  ],
  variants: [],
  props: [
    { name: "command", type: "string", description: "The command line." },
    { name: "cwd", type: "string", description: "Working directory shown before the prompt." },
    { name: "output", type: "string | TerminalLine[]", description: "Raw text (ANSI SGR colours mapped to severities) or lines { text, level? }." },
    { name: "exitCode", type: "number", description: "Undefined while running." },
    { name: "running", type: "boolean", default: "exitCode === undefined", description: "Pass false with no exit code for a stopped command." },
    { name: "startedAt", type: "Date | number", description: "Drives the live elapsed time." },
    { name: "duration", type: "number", description: "ms, once finished." },
    { name: "maxLines", type: "number", default: "14", description: "Past this, output folds to its last lines." },
    { name: "defaultExpanded", type: "boolean", default: "false", description: "Start unfolded." },
    { name: "copyable", type: "boolean", default: "true", description: "Show the copy button." },
  ],
  states: ["data-status=running|success|error|cancelled", "terminal-line: data-level"],
  tokens: ["ink", "ink-foreground", "border", "foreground", "muted-foreground", "info", "success", "warning", "destructive", "accent", "ring", "font-mono", "text-code", "text-caption"],
  motion: ["stream", "press", "hover"],
  accessibility: {
    role: "figure with a named log",
    keyboard: [
      { keys: "Tab", action: "Reaches copy, the fold toggle and the scrollable output" },
      { keys: "Arrow keys (on output)", action: "Scroll the output" },
    ],
    notes: [
      "Streaming lines are not announced; completion is announced once (\"pnpm test finished with exit code 1\").",
      "ANSI colours never pass through: each maps to a semantic token, so output is legible in every theme.",
      "Exit status is text, not only colour.",
    ],
  },
  registryDependencies: ["utils", "icons", "status", "time", "announce", "elapsed"],
  dependencies: [],
  example: `<Terminal command="pnpm test auth" output={log} exitCode={1} duration={4200} />`,
});
