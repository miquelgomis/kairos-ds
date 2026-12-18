import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "VoiceInput",
  slug: "voice-input",
  kind: "agent",
  group: "Conversation",
  summary: "Dictation control for a prompt: record, elapsed time, a live level history, and transcribing state. You own the microphone.",
  use: ["Prompt toolbars that accept speech", "Any recorder where people need to see they are being heard"],
  avoid: ["Full voice conversations with turn-taking: build on top of this with your own session state"],
  parts: [
    { name: "VoiceInput", slot: "voice-input", description: "Root." },
    { name: "VoiceInput (button)", slot: "voice-input-button", description: "The record toggle, and discard while recording." },
    { name: "VoiceInput (level)", slot: "voice-input-level", description: "Recent input level, newest on the right." },
    { name: "VoiceInput (transcribing)", slot: "voice-input-transcribing", description: "Transcribing label with elapsed time." },
  ],
  variants: [{ name: "status", values: ["idle", "recording", "transcribing"], default: "idle" }],
  props: [
    { name: "labels", type: "Partial<VoiceInputLabels>", description: "Every string, for translation: dictate, stopAndTranscribe, transcribing, discard and the four announcements. Defaults in defaultVoiceInputLabels." },
    { name: "status", type: "\"idle\" | \"recording\" | \"transcribing\"", description: "Current state, owned by you." },
    { name: "level", type: "number", default: "0", description: "Live input level 0–1 from your analyser; sampled ~12 times a second." },
    { name: "startedAt", type: "Date | number", description: "Start of the current state; defaults to when it changed." },
    { name: "onStart / onStop / onCancel", type: "() => void", description: "Record, stop and keep, stop and discard." },
    { name: "bars", type: "number", default: "16", description: "Length of the level history, 1–256; a non-finite value falls back to 16." },
    { name: "disabled", type: "boolean", description: "Disables starting. A recording in progress can still be stopped." },
    { name: "micIcon", type: "ReactNode", description: "Replaces the microphone glyph. Any icon source." },
    { name: "stopIcon", type: "ReactNode", description: "Replaces the stop glyph shown while recording." },
  ],
  states: ["data-status=idle|recording|transcribing"],
  tokens: ["primary", "ai", "foreground", "background", "card", "border", "muted-foreground", "accent", "ring", "font-mono"],
  motion: ["snap-in", "press"],
  accessibility: {
    role: "button (toggle)",
    keyboard: [
      { keys: "Enter / Space", action: "Starts recording, or stops and transcribes" },
      { keys: "Escape (while recording)", action: "Discards the recording" },
    ],
    notes: [
      "One toggle (\"Dictate\", aria-pressed) stays in place through every state, so focus never jumps.",
      "Start, stop, discard and transcription are announced once each.",
      "The level history is decorative; the elapsed time carries a spoken label.",
      "No microphone or speech API is used inside the component.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce", "elapsed"],
  dependencies: [],
  example: `<VoiceInput status={status} level={level} onStart={start} onStop={stop} onCancel={discard} />`,
});
