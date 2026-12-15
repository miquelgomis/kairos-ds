import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Domain Verification",
  slug: "domain-verification",
  kind: "core",
  group: "Account",
  summary: "Prove control of a domain by a mailbox at the domain, a meta tag, a DNS TXT record or an uploaded file, easiest first, with copyable values, a hand-off to a developer and a spoken check result.",
  use: ["Claiming a listing or an organisation by its website", "Enabling SSO or email sending for a domain", "Any flow that must prove a person controls a domain"],
  avoid: ["Verifying a single email address: use OtpVerification or MagicLinkSent", "Showing that something is verified: use VerificationBadge"],
  parts: [
    { name: "DomainVerification", slot: "domain-verification", description: "Section with the title, the result and the methods." },
    { name: "(internal)", slot: "domain-verification-method", description: "One method (accordion item, data-method)." },
    { name: "(internal)", slot: "domain-verification-verify", description: "Verify now / Checking… / Check again." },
    { name: "(internal)", slot: "domain-verification-result", description: "Success or failure alert." },
    { name: "(internal)", slot: "domain-verification-handoff", description: "Copy instructions and email them to a developer." },
  ],
  variants: [],
  props: [
    { name: "domain / token", type: "string", description: "The domain (no protocol) and the secret the checks look for." },
    { name: "methods", type: "(\"email\" | \"meta\" | \"dns\" | \"file\")[]", default: "[\"email\", \"meta\", \"dns\", \"file\"]", description: "Shown in this order; the first is marked easiest and opens first." },
    { name: "onVerify", type: "(method) => Promise<{ ok; reason? } | boolean>", description: "Runs the check. A thrown error counts as a failure with its message." },
    { name: "onSendEmail", type: "(address) => Promise<void>", description: "Sends the link to the chosen mailbox." },
    { name: "status / failureReason / lastCheckedAt", type: "\"idle\" | \"pending\" | \"verified\" | \"failed\" / string / Date", description: "Control the state from your server." },
    { name: "dnsHost / dnsPrefix / metaName / filePath / mailboxes", type: "string / string / string / string / string[]", description: "The values each method asks for." },
    { name: "labels", type: "DomainVerificationLabelsInput", description: "Every string, for translation: method titles and hints under their method ({ dns: { title } }), steps, buttons, results, announcements and the developer instructions. Defaults in defaultDomainVerificationLabels." },
    { name: "productName / titleAs", type: "string / \"h2\" | \"h3\" | \"h4\"", description: "Used in the developer instructions; heading level." },
  ],
  states: ["data-status", "data-method", "aria-busy"],
  tokens: ["card", "border", "foreground", "muted-foreground", "input", "highlight", "highlight-foreground", "primary", "success", "destructive"],
  motion: ["press", "snap-in", "collapse"],
  accessibility: {
    role: "region (section labelled by its title)",
    keyboard: [
      { keys: "Enter / Space", action: "Opens a method; runs the check" },
      { keys: "Arrow keys", action: "Choose the mailbox (native radio group)" },
      { keys: "Tab", action: "Moves through copy buttons and actions" },
    ],
    notes: [
      "Checking, success and failure are announced; failure is assertive and says why.",
      "The verify button keeps focus while checking (pending, aria-busy) instead of disabling.",
      "Every value has a labelled read-only field and a copy button.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce", "format", "locale-provider", "accordion", "alert", "button", "copy-button"],
  dependencies: [],
  example: "<DomainVerification domain=\"example.com\" token=\"k7f2-91ab\" onVerify={check} onSendEmail={send} />",
});
