import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ChatWidget",
  slug: "chat-widget",
  kind: "agent",
  group: "Conversation",
  summary: "A support chat for any website: a corner launcher with an unread badge and a non-modal panel that goes full screen on phones.",
  use: ["Customer support bots and live chat on marketing sites, stores and dashboards"],
  avoid: ["The main surface of an app: lay out Conversation and PromptInput in the page", "Blocking the page: the panel is deliberately non-modal"],
  parts: [
    { name: "ChatWidget", slot: "(none: context and dialog root)", description: "Open state, unread count and side." },
    { name: "ChatWidgetTrigger", slot: "chat-widget-trigger", description: "Round launcher in the corner." },
    { name: "ChatWidgetTrigger (badge)", slot: "chat-widget-badge", description: "Unread count while closed." },
    { name: "ChatWidgetPanel", slot: "chat-widget-panel", description: "Non-modal dialog above the launcher; full screen under the sm breakpoint." },
    { name: "ChatWidgetHeader", slot: "chat-widget-header", description: "Avatar, name, availability, minimise and end." },
    { name: "ChatWidgetHeader (title)", slot: "chat-widget-title", description: "Dialog title." },
    { name: "ChatWidgetHeader (status)", slot: "chat-widget-status", description: "Availability text." },
    { name: "ChatWidgetHeader (action)", slot: "chat-widget-action", description: "Header icon button." },
    { name: "ChatWidgetBody", slot: "chat-widget-body", description: "Holds the Conversation." },
    { name: "ChatWidgetFooter", slot: "chat-widget-footer", description: "Holds the PromptInput and notes." },
    { name: "ChatWidgetHeader (avatar)", slot: "chat-widget-avatar", description: "The custom avatar host." },
  ],
  variants: [{ name: "variant (trigger)", values: ["default", "primary"], default: "default", description: "Ink launcher, or the accent when chat is the page's main call to action." }],
  props: [
    { name: "labels", type: "Partial<ChatWidgetLabels>", description: "On ChatWidget; parts read them. Every string, for translation: trigger (launcher name; its label prop still wins), triggerUnread(label, n, fmt), unreadAnnouncement(n, fmt), minimise, end and status words. Defaults in defaultChatWidgetLabels." },
    { name: "open / defaultOpen / onOpenChange", type: "boolean", description: "Panel state." },
    { name: "unread", type: "number", default: "0", description: "Replies that arrived while closed." },
    { name: "side", type: "\"left\" | \"right\"", default: "\"right\"", description: "Viewport corner." },
    { name: "label (trigger)", type: "string", default: "\"Chat with us\"", description: "Launcher name." },
    { name: "name / avatarUrl / status / statusText (header)", type: "string", description: "Who answers and whether they are available." },
    { name: "actions / onEnd (header)", type: "ReactNode / () => void", description: "Extra controls; End chat." },
    { name: "dropToAttach (panel)", type: "boolean", default: "true", description: "Files dropped anywhere on the panel attach to its PromptInput, with a \"Drop to attach\" overlay." },
    { name: "container (panel)", type: "HTMLElement | null", description: "Portal target, e.g. a framed preview. Default document.body." },
    { name: "avatar (ChatWidgetHeader)", type: "ReactNode", description: "A custom avatar: a logo, an icon from any source, or an <Avatar>. Used when avatarUrl is not set." },
  ],
  states: ["data-state=open|closed", "data-status=online|away|offline (header)", "data-variant (trigger)"],
  tokens: ["popover", "popover-foreground", "foreground", "background", "primary", "primary-foreground", "primary-hover", "highlight", "highlight-foreground", "border", "muted-foreground", "accent", "success", "warning", "ring", "font-display", "text-heading-4", "text-caption", "z-header", "z-modal"],
  motion: ["enter-popover", "exit-popover", "press", "snap-in"],
  accessibility: {
    role: "dialog (non-modal)",
    keyboard: [
      { keys: "Enter / Space (launcher)", action: "Opens the panel and moves focus into it" },
      { keys: "Escape", action: "Minimises and returns focus to the launcher" },
      { keys: "Tab", action: "Moves through the panel; the page behind stays reachable" },
    ],
    notes: [
      "Clicking the page does not close the panel: people read the page while they chat.",
      "The launcher's name includes the unread count; new unread replies are announced while closed.",
      "Availability is written in text; the dot only reinforces it.",
      "Customers attach photos and documents with the composer's Attach button, paste, or by dropping on the panel; sent files render with MessageAttachments.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce", "prompt-input"],
  dependencies: ["radix-ui", "class-variance-authority"],
  example: `<ChatWidget unread={1}>
  <ChatWidgetTrigger />
  <ChatWidgetPanel>
    <ChatWidgetHeader name="Nora" statusText="Usually replies in 2 min" />
    <ChatWidgetBody>
      <Conversation className="flex-1">
        <ConversationContent contentClassName="gap-4 px-4">{messages}</ConversationContent>
        <ConversationScrollButton />
      </Conversation>
    </ChatWidgetBody>
    <ChatWidgetFooter>
      <PromptInput onSubmit={send}><PromptInputTextarea /></PromptInput>
    </ChatWidgetFooter>
  </ChatWidgetPanel>
</ChatWidget>`,
});
