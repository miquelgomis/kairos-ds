import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "PromptInput",
  slug: "prompt-input",
  kind: "agent",
  group: "Conversation",
  summary: "The chat input where a person instructs an agent: text plus attachments by picker, drag and drop or paste, uploaded while they write. Enter sends; the send button becomes Stop while the agent works.",
  use: ["Chat and command surfaces for agents: the message composer", "Support chat composers that take photos, files and documents"],
  avoid: ["Ordinary form text: use Textarea", "A standalone upload form: use FileUpload"],
  parts: [
    { name: "PromptInput", slot: "prompt-input", description: "The <form>; owns value, attachments and status. Also a drop target." },
    { name: "PromptInputTextarea", slot: "prompt-input-textarea", description: "Auto-growing textarea; pasted files and screenshots become attachments." },
    { name: "PromptInputToolbar", slot: "prompt-input-toolbar", description: "Row for attach, model picker and submit." },
    { name: "PromptInputAttach", slot: "prompt-input-attach", description: "Opens the file picker." },
    { name: "PromptInputAttachments", slot: "prompt-input-attachments", description: "Chips for files waiting to send, plus rejection notices." },
    { name: "PromptInputAttachments (rejections)", slot: "prompt-input-rejections", description: "Why files were turned away (type, size, count)." },
    { name: "PromptInputAttachments (alt)", slot: "prompt-input-alt", description: "Optional description for an image." },
    { name: "PromptInputSubmit", slot: "prompt-input-submit", description: "Send, or Stop while streaming." },
    { name: "PromptInputSubmit (blocked)", slot: "prompt-input-blocked", description: "Why Send is unavailable (uploads running, failed files)." },
    { name: "PromptInputDropArea", slot: "prompt-input-drop-area", description: "Wrap a conversation or panel so drops anywhere in it attach to the composer inside." },
    { name: "DropOverlay", slot: "drop-overlay", description: "\"Drop to attach\" sheet shown while files hover." },
  ],
  variants: [{ name: "status", values: ["idle", "streaming"], default: "idle" }],
  props: [
    { name: "labels", type: "Partial<PromptInputLabels>", description: "Every string of the composer and its parts, for translation: placeholder, prompt name, attach/send/stop, the drop sheet, rejection and blocked messages (counts with fmt for locale digits), describeAccept(accept), the alt-text popover and screenshotName(time, ext). Defaults in defaultPromptInputLabels." },
    { name: "onSend", type: "(message: { text, attachments }) => unknown", description: "Every send as a message object; return false to keep text and files. A returned promise is awaited: text and files clear once it resolves, and stay if it rejects or resolves to false." },
    { name: "onSubmit", type: "(prompt: string, message?: { text, attachments }) => unknown", description: "The trimmed prompt; the message object follows when files are attached. Kept for compatibility. Promises and false work as in onSend." },
    { name: "onStop", type: "() => void", description: "Interrupts the agent." },
    { name: "status", type: "\"idle\" | \"streaming\"", default: "\"idle\"", description: "Streaming swaps Send for Stop." },
    { name: "value / defaultValue / onValueChange", type: "string", description: "Controlled or uncontrolled text." },
    { name: "accept", type: "string", description: "Accepted types, as in <input accept>: \"image/*,.pdf\"." },
    { name: "maxSize", type: "number", description: "Largest file in bytes." },
    { name: "maxFiles", type: "number", default: "10", description: "Most files per message." },
    { name: "onUpload", type: "(file, { signal, onProgress }) => Promise<{ url? } | void>", description: "Uploads each file as it is added; throw to fail with a message. Omit to send File objects." },
    { name: "onReject", type: "(rejections) => void", description: "Files turned away, each with reason and message." },
    { name: "onAttachmentsChange", type: "(attachments) => void", description: "Every change to the list." },
    { name: "allowSendWhileUploading", type: "boolean", default: "false", description: "Let Send go before uploads finish." },
    { name: "attachmentsDisabled", type: "boolean", default: "false", description: "Turns off picker, drop and paste." },
    { name: "usePromptInputContext()", type: "hook", description: "State and actions for custom parts." },
  ],
  states: ["data-status", "data-dragging", ":focus-within"],
  tokens: ["card", "input", "ring", "foreground", "muted-foreground", "secondary", "background", "ai", "destructive", "border", "accent", "primary", "radius-2xl", "font-display", "shadow-sm"],
  motion: ["hover", "reveal", "fade-in", "layout"],
  accessibility: {
    role: "form",
    keyboard: [
      { keys: "Enter", action: "Sends (not while composing with an IME)" },
      { keys: "Shift+Enter", action: "New line" },
      { keys: "Ctrl/Cmd+V (textarea)", action: "Pastes a screenshot or copied file as an attachment" },
      { keys: "Enter / Space (Attach)", action: "Opens the file picker" },
      { keys: "Tab", action: "Reaches each file's Alt, Retry and Remove controls" },
    ],
    notes: [
      "Stop is always enabled while streaming: interrupting must never wait.",
      "The textarea is labelled \"Prompt\" by default.",
      "Added, rejected and removed files are announced (\"2 files attached\", \"photo.png removed\"); focus never moves on its own.",
      "Removing a file hands focus to its neighbour, so keyboard users never lose their place.",
      "When Send is unavailable, the reason is written beside it and linked with aria-describedby.",
      "Image previews are object URLs: revoked on remove and unmount; after a send they belong to the message.",
      "Drag and drop is a pointer shortcut; the Attach button and paste cover keyboard users.",
      "A send that rejects keeps the text and files, announces labels.sendFailed and writes it beside Send; Send is aria-busy while an async send is pending.",
    ],
  },
  registryDependencies: ["utils", "button", "icons", "announce", "attachment", "popover", "icon"],
  dependencies: [],
  example: `<PromptInputDropArea className="flex h-[32rem] flex-col">
  <Conversation className="flex-1">…</Conversation>
  <PromptInput accept="image/*,.pdf,.log" maxSize={10_000_000} onUpload={upload} onSend={({ text, attachments }) => send(text, attachments)}>
    <PromptInputAttachments />
    <PromptInputTextarea />
    <PromptInputToolbar>
      <PromptInputAttach />
      <PromptInputSubmit />
    </PromptInputToolbar>
  </PromptInput>
</PromptInputDropArea>`,
});
