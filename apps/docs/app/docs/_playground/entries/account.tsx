"use client";

import {
  AccountHome,
  AccountHomeCard,
  AccountHomeGrid,
  AccountHomeSection,
  AccountHomeTile,
  AccountSwitcher,
  AddToCalendar,
  Alert,
  AlertDescription,
  AlertTitle,
  AuthCard,
  AuthCardBody,
  AuthCardBrand,
  AuthCardDescription,
  AuthCardFooter,
  AuthCardHeader,
  AuthCardLegal,
  AuthCardTitle,
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  ComplianceFacts,
  ConnectedAccounts,
  CopyButton,
  DangerConfirm,
  DangerZone,
  DangerZoneItem,
  DataExportRequest,
  DirectoryListingActions,
  DirectoryListingAside,
  DirectoryListingBadges,
  DirectoryListingBody,
  DirectoryListingCard,
  DirectoryListingExcerpt,
  DirectoryListingFeatures,
  DirectoryListingHeader,
  DirectoryListingLogo,
  DirectoryListingMeta,
  DirectoryListingMetaItem,
  DirectoryListingPrice,
  DirectoryListingTagline,
  DirectoryListingTitle,
  DomainVerification,
  DropdownMenuItem,
  EditableFieldGroup,
  EditableFieldRow,
  EmailButton,
  EmailCallout,
  EmailFacts,
  EmailFooter,
  EmailHeading,
  EmailLayout,
  EmailPreview,
  EmailSection,
  EmailText,
  EmojiReactions,
  Fab,
  Field,
  FieldLabel,
  ForgotPasswordForm,
  IdentityVerificationFlow,
  Input,
  InviteMembers,
  MagicLinkSent,
  MembersList,
  NotificationPreferences,
  OrgSwitcher,
  OtpVerification,
  PasskeyButton,
  PasskeyManager,
  PendingDeletion,
  PermissionsMatrix,
  ProfileCard,
  ProfileCompleteness,
  ReauthDialog,
  ResetPasswordForm,
  SessionList,
  SettingsCard,
  SettingsNav,
  SettingsSection,
  SignInForm,
  SignUpForm,
  SocialLoginButtons,
  SsoDomainPrompt,
  ToggleGroup,
  ToggleGroupItem,
  TwoFactorSetup,
  UserMenu,
  VerificationBadge,
  VoteButton,
  renderEmail,
  type AccountMember,
  type AccountSession,
  type ConnectedAccount,
  type NotificationGroup,
  type Passkey,
  type Reaction,
  type RenderedEmail,
  type RoleOption,
} from "@kairos-ds/ui";
import {
  Bell,
  Bold,
  ChevronLeft,
  ChevronRight,
  Code2,
  CreditCard,
  Flame,
  Italic,
  KeyRound,
  Lock,
  MapPin,
  MessageCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Underline,
  User,
  Users,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { join, pick, text, type PlaygroundEntry, type Props } from "../types";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** A select's value as a literal type, or undefined when left out. */
const lit = <T extends string>(v: unknown) => (typeof v === "string" && v ? (v as T) : undefined);
/** A number field's value, or the fallback. */
const num = (v: unknown, fallback: number) => (typeof v === "number" ? v : fallback);
/** The attributes without the named playground-only ones (`name="…"`, `name={…}` or a bare `name`). */
const strip = (attrs: string, ...names: string[]) =>
  names
    .reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}(=("[^"]*"|\\{[^}]*\\}))?(?=\\s|$)`, "g"), ""), attrs)
    .replace(/\s+/g, " ")
    .trim();
/** `Name a b` from parts, dropping the empty ones. */
const tag = (name: string, ...parts: string[]) => join(name, parts.filter(Boolean).join(" "));
const icon = { strokeWidth: 1.75 } as const;
const noop = () => {};
/** A link that goes nowhere on the stage. */
const link = (href: string, label: string) => (
  <a href={href} onClick={(e) => e.preventDefault()}>
    {label}
  </a>
);

/* Fixed dates, so every render prints the same thing. "Now" is 16 December 2026, 10:00 UTC. */
const NOW = Date.UTC(2026, 11, 16, 10, 0);
const minutesAgo = (m: number) => new Date(NOW - m * 60_000);
const daysAgo = (d: number) => new Date(NOW - d * 86_400_000);

const providers = [
  { id: "google", name: "Google" },
  { id: "apple", name: "Apple" },
  { id: "github", name: "GitHub" },
  { id: "microsoft", name: "Microsoft" },
  { id: "linkedin", name: "LinkedIn" },
  { id: "x", name: "X" },
];

const roles: RoleOption[] = [
  { value: "admin", label: "Admin", description: "Everything except billing and deleting the workspace" },
  { value: "editor", label: "Editor", description: "Edit listings, prices and calendars" },
  { value: "viewer", label: "Viewer", description: "See bookings and reports" },
  { value: "cleaner", label: "Cleaning crew", description: "Check-out times and notes only", custom: true },
];

/* -------------------------------------------------------------------------- */
/* Stages with state                                                          */
/* -------------------------------------------------------------------------- */

const accounts = [
  { id: "guest", name: "Ines Rocha", email: "ines@example.com", tag: "Guest" },
  { id: "host", name: "Ines Rocha", email: "ines@cabins.es", tag: "Host" },
  { id: "work", name: "Ines Rocha", email: "ines@acme.com", signedOut: true },
];

function AccountSwitcherStage(p: Props) {
  const [value, setValue] = useState("guest");
  return (
    <AccountSwitcher
      accounts={accounts}
      value={value}
      onValueChange={setValue}
      onAddAccount={noop}
      onSignOutAll={noop}
      trigger={lit<"full" | "avatar">(p.trigger)}
      align={lit<"start" | "center" | "end">(p.align)}
      className={p.trigger === "avatar" ? undefined : "w-72 max-w-full"}
    />
  );
}

const organizations = [
  { id: "tide", name: "Tidewater Cabins", role: "Owner", plan: "Pro" },
  { id: "acme", name: "Acme Travel", role: "Admin" },
  { id: "north", name: "North Coast Stays", role: "Member" },
  { id: "harbour", name: "Harbour Lofts", role: "Member" },
  { id: "pine", name: "Pinewood Retreats", role: "Viewer" },
  { id: "salt", name: "Salt Marsh Inns", role: "Member" },
];

function OrgSwitcherStage({ count, create, searchable, createLabel, noun, hotkeys, align }: Props) {
  const [value, setValue] = useState("tide");
  return (
    <OrgSwitcher
      organizations={organizations.slice(0, Math.max(1, num(count, 3)))}
      value={value}
      onValueChange={setValue}
      onCreate={create ? noop : undefined}
      createLabel={text(createLabel) || undefined}
      noun={text(noun) || undefined}
      hotkeys={hotkeys === true}
      searchable={searchable ? true : undefined}
      align={lit<"start" | "center" | "end">(align)}
      className="w-64"
    />
  );
}

function EditableFieldStage({ label, value, open, emptyText, dirty, description, locked }: Props) {
  const [isOpen, setOpen] = useState(open === true);
  const [draft, setDraft] = useState(text(value));
  return (
    <EditableFieldGroup className="rounded-2xl border border-border bg-card px-4 sm:px-5">
      <EditableFieldRow
        label={text(label)}
        value={text(value) || null}
        emptyText={text(emptyText) || undefined}
        dirty={dirty === true}
        description={description as ReactNode}
        locked={locked as ReactNode}
        open={isOpen}
        onOpenChange={setOpen}
        onCancel={() => setDraft(text(value))}
        onSave={noop}
      >
        <Field>
          <FieldLabel>{text(label)}</FieldLabel>
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} />
        </Field>
      </EditableFieldRow>
      <EditableFieldRow label="Email" value="i•••@example.com" locked="Change it from Login and security." />
    </EditableFieldGroup>
  );
}

/** A sample email built from the kit. */
function sampleEmail(v: Props) {
  const tone = lit<"info" | "success" | "warning" | "danger">(v.calloutTone);
  return (
    <EmailLayout
      subject={text(v.subject) || "Sign in to Brightloop"}
      preheader="Your sign-in link works once and expires in 15 minutes."
      brand={{ name: "Brightloop", href: "https://brightloop.example" }}
      dir={lit<"ltr" | "rtl">(v.dir)}
      footer={
        <EmailFooter
          reason="You get this because someone asked for a sign-in link for this address. If it was not you, ignore it."
          company="Brightloop GmbH"
          address="Torstraße 140, 10119 Berlin, Germany"
        />
      }
    >
      <EmailHeading>{text(v.heading) || "Sign in to Brightloop"}</EmailHeading>
      <EmailText>Use the button to sign in on this device. The link works once and expires in 15 minutes.</EmailText>
      <EmailButton href="https://brightloop.example/auth/link?token=7f3a9c2e" variant={lit<"primary" | "outline">(v.buttonVariant)} fullWidth={v.fullWidth === true}>
        Sign in
      </EmailButton>
      {v.facts ? (
        <EmailSection tone={lit<"default" | "raised">(v.sectionTone)}>
          <EmailFacts
            rows={[
              { label: "Requested from", value: "Safari on macOS" },
              { label: "Near", value: "Berlin, Germany" },
            ]}
          />
        </EmailSection>
      ) : null}
      {tone ? <EmailCallout tone={tone}>Did not ask for this? Nobody can sign in without the link, so you can ignore this email.</EmailCallout> : null}
    </EmailLayout>
  );
}

/** The sample email rendered to HTML in the browser. The stage remounts on every change, so `v` is read once. */
function useRendered(v: Props) {
  const [out, setOut] = useState<RenderedEmail | null>(null);
  useEffect(() => {
    let live = true;
    renderEmail(sampleEmail(v)).then((r) => live && setOut(r));
    return () => {
      live = false;
    };
  }, [v]);
  return out;
}

const emailPlaceholder = <div className="h-[32rem] w-full rounded-2xl border border-border bg-card" aria-busy="true" />;

function EmailKitStage(p: Props) {
  const rendered = useRendered(p);
  if (!rendered) return emailPlaceholder;
  return <EmailPreview html={rendered.html} text={rendered.text} subject={rendered.subject} from="Brightloop <hello@brightloop.example>" preheader={rendered.preheader} />;
}

const previewEmail: Props = { facts: true, calloutTone: "info" };

function EmailPreviewStage({ subject, from, preheader, withText, ...p }: Props) {
  const rendered = useRendered(previewEmail);
  if (!rendered) return emailPlaceholder;
  return (
    <EmailPreview
      {...p}
      html={rendered.html}
      text={withText ? rendered.text : undefined}
      subject={text(subject) || undefined}
      from={text(from) || undefined}
      preheader={text(preheader) || undefined}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Fixtures                                                                   */
/* -------------------------------------------------------------------------- */

const reactions: Reaction[] = [
  { emoji: "🎉", count: 6, reacted: true, users: ["You", "Ana Ruiz", "Leo Martín", "Marta Puig", "Joan Vidal", "Sara Gil"], label: "party popper" },
  { emoji: "🚀", count: 3, users: ["Ana Ruiz", "Leo Martín", "Pau Serra"], label: "rocket" },
  { emoji: "👀", count: 1, users: ["Marta Puig"], label: "eyes" },
  { emoji: "👍", count: 12, users: ["Ana Ruiz", "Pau Serra", "Sara Gil"], label: "thumbs up" },
  { emoji: "💯", count: 4, users: ["Joan Vidal"], label: "hundred points" },
];

const members: AccountMember[] = [
  { id: "1", name: "Ines Rocha", email: "ines@tidewater.es", role: "admin", owner: true, you: true, twoFactor: true, lastActiveAt: new Date(NOW) },
  { id: "2", name: "Theo Laurent", email: "theo@tidewater.es", role: "editor", twoFactor: true, sso: true, lastActiveAt: minutesAgo(180) },
  { id: "3", name: "Ana Prieto", email: "ana@tidewater.es", role: "viewer", twoFactor: false, lastActiveAt: daysAgo(12) },
  { id: "4", email: "lucas@gmail.com", role: "cleaner", status: "invited", invitedAt: daysAgo(2) },
  { id: "5", email: "noor@tidewater.es", role: "viewer", status: "expired", invitedAt: daysAgo(20) },
];

const notificationGroups: NotificationGroup[] = [
  {
    id: "account",
    label: "Account",
    topics: [
      { id: "security", label: "Security alerts", description: "Sign-ins from new devices, password changes", required: ["email"], requiredReason: "We always email you about security" },
      { id: "receipts", label: "Receipts and payouts", required: ["email"], requiredReason: "Required for your records", channels: ["email", "push"] },
    ],
  },
  {
    id: "trips",
    label: "Trips",
    description: "About stays you've booked",
    topics: [
      { id: "messages", label: "Messages from hosts" },
      { id: "reminders", label: "Check-in reminders" },
    ],
  },
];
const marketingGroup: NotificationGroup = {
  id: "marketing",
  label: "Offers and inspiration",
  topics: [
    { id: "deals", label: "Deals on saved places", marketing: true },
    { id: "news", label: "Newsletter", marketing: true, channels: ["email"] },
  ],
};

const passkeys: Passkey[] = [
  { id: "1", name: "iCloud Keychain", syncedVia: "Synced with iCloud", createdAt: daysAgo(210), lastUsedAt: minutesAgo(90) },
  { id: "2", name: "YubiKey 5C", kind: "security-key", createdAt: daysAgo(500), lastUsedAt: null },
  { id: "3", name: "Chrome on Windows", createdAt: daysAgo(30), lastUsedAt: daysAgo(6) },
];

const sessions: AccountSession[] = [
  { id: "1", device: "MacBook Air", kind: "laptop", browser: "Safari 19", os: "macOS", location: "Valencia, Spain", ip: "84.120.33.10", lastActiveAt: new Date(NOW), current: true },
  { id: "2", device: "iPhone 16", kind: "mobile", browser: "Tidewater 4.2", os: "iOS", location: "Valencia, Spain", ip: "84.120.33.18", lastActiveAt: minutesAgo(48) },
  { id: "3", device: "Windows PC", kind: "desktop", browser: "Edge 142", os: "Windows 11", location: "Lyon, France", ip: "92.154.7.201", lastActiveAt: daysAgo(6) },
  { id: "4", device: "iPad mini", kind: "tablet", browser: "Safari 19", os: "iPadOS", location: "Porto, Portugal", ip: "85.240.12.77", lastActiveAt: daysAgo(21) },
];

const settingsGroups = (icons: boolean, badges: boolean) => [
  {
    label: "Account",
    items: [
      { id: "personal", label: "Personal info", icon: icons ? <User {...icon} /> : undefined },
      { id: "security", label: "Login and security", icon: icons ? <Lock {...icon} /> : undefined },
      { id: "notifications", label: "Notifications", icon: icons ? <Bell {...icon} /> : undefined },
      { id: "payments", label: "Payments", icon: icons ? <CreditCard {...icon} /> : undefined, badge: badges ? "1" : undefined },
    ],
  },
  {
    label: "Workspace",
    items: [
      { id: "members", label: "Members", icon: icons ? <Users {...icon} /> : undefined },
      { id: "privacy", label: "Privacy and data", icon: icons ? <ShieldCheck {...icon} /> : undefined },
      { id: "danger", label: "Danger zone", icon: icons ? <TriangleAlert {...icon} /> : undefined, tone: "destructive" as const },
    ],
  },
];

const fakeQr = (
  <svg viewBox="0 0 21 21" shapeRendering="crispEdges" aria-label="QR code for Tidewater">
    {Array.from({ length: 21 * 21 }, (_, i) => {
      const x = i % 21;
      const y = Math.floor(i / 21);
      const finder = (cx: number, cy: number) =>
        x >= cx && x < cx + 7 && y >= cy && y < cy + 7 && (x === cx || x === cx + 6 || y === cy || y === cy + 6 || (x >= cx + 2 && x <= cx + 4 && y >= cy + 2 && y <= cy + 4));
      const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      const on = inFinder ? finder(0, 0) || finder(14, 0) || finder(0, 14) : (x * 7 + y * 13 + x * y) % 5 < 2;
      return on ? <rect key={i} x={x} y={y} width={1} height={1} fill="currentColor" /> : null;
    })}
  </svg>
);

const authMedia = (
  <div className="grid size-full min-h-80 content-end gap-2 bg-[radial-gradient(circle_at_30%_20%,var(--primary),transparent_60%)] p-8">
    <p className="font-display text-heading-3 text-balance">“Booking a cabin took two minutes.”</p>
    <p className="text-body-sm opacity-80">Marta Vidal, host in Llanes</p>
  </div>
);

const placementClass = { "bottom-end": "end-4", "bottom-start": "start-4", "bottom-center": "inset-x-0 mx-auto w-fit" } as const;

/* -------------------------------------------------------------------------- */
/* Entries                                                                    */
/* -------------------------------------------------------------------------- */

/** Playgrounds for the account area. */
export const account: Record<string, PlaygroundEntry> = {
  "account-home": {
    render: (p) => (
      <AccountHome
        headingAs={lit<"h1" | "h2" | "h3" | "h4" | "h5" | "h6">(p.headingAs)}
        name={text(p.name)}
        subtitle={p.subtitle ? <>Ines Rocha, ines@example.com · {link("#profile", "Go to profile")}</> : undefined}
        attention={
          p.attention ? (
            <Alert variant="warning">
              <AlertTitle>Confirm your phone number</AlertTitle>
              <AlertDescription>Hosts need a way to reach you before your Lisbon trip.</AlertDescription>
            </Alert>
          ) : undefined
        }
      >
        {p.cards ? (
          <AccountHomeSection title="Coming up">
            <div className="grid gap-3 sm:grid-cols-2">
              <AccountHomeCard label="Next trip" value="Lisbon · 12–16 Feb" detail="Alfama loft, 4 nights" action={<Button size="sm" variant="secondary">View trip</Button>} />
              <AccountHomeCard label="Travel credit" value="€42.10" detail="Expires 30 June" />
            </div>
          </AccountHomeSection>
        ) : null}
        <AccountHomeGrid columns={Number(text(p.columns) || 3) as 2 | 3 | 4}>
          <AccountHomeTile href="#personal" icon={<User {...icon} />} title="Personal info" description="Name, phone and how we reach you" />
          <AccountHomeTile href="#security" icon={<ShieldCheck {...icon} />} title="Login and security" description="Password, passkeys, devices" badge={p.badge ? "1" : undefined} />
          <AccountHomeTile href="#payments" icon={<CreditCard {...icon} />} title="Payments and payouts" description="Cards, coupons, credits" />
          <AccountHomeTile href="#notifications" icon={<Bell {...icon} />} title="Notifications" description="Email, push and SMS" />
          <AccountHomeTile href="#privacy" icon={<Lock {...icon} />} title="Privacy and sharing" description="Download or delete your data" />
          <AccountHomeTile href="#members" icon={<Users {...icon} />} title="Co-hosts" description="Invite people to help" />
        </AccountHomeGrid>
      </AccountHome>
    ),
    extra: [
      { name: "name", kind: "text", default: "Account", description: "The page heading." },
      { name: "subtitle", kind: "boolean", default: true, description: "A line under the heading." },
      { name: "attention", kind: "boolean", default: false, description: "An Alert above everything else." },
      { name: "cards", kind: "boolean", default: true, description: "An AccountHomeSection with two AccountHomeCards." },
      { name: "columns", kind: "select", options: ["2", "3", "4"], default: "3", description: "AccountHomeGrid columns." },
      { name: "badge", kind: "boolean", default: true, description: "A badge on the security tile." },
    ],
    override: { headingAs: { default: "h2" } },
    stageClassName: "w-[min(60rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("AccountHome", strip(attrs, "name", "subtitle", "attention", "cards", "columns", "badge"), `name=${JSON.stringify(text(v.name))}`, v.subtitle ? "subtitle={subtitle}" : "", v.attention ? 'attention={<Alert variant="warning">…</Alert>}' : "")}>${
        v.cards
          ? `\n  <AccountHomeSection title="Coming up">\n    <AccountHomeCard label="Next trip" value="Lisbon · 12–16 Feb" detail="Alfama loft, 4 nights" action={<Button size="sm" variant="secondary">View trip</Button>} />\n    <AccountHomeCard label="Travel credit" value="€42.10" detail="Expires 30 June" />\n  </AccountHomeSection>`
          : ""
      }\n  <${tag("AccountHomeGrid", v.columns && v.columns !== "3" ? `columns={${String(v.columns)}}` : "")}>\n    <AccountHomeTile href="/account/personal" icon={<User />} title="Personal info" description="Name, phone and how we reach you" />\n    <${tag("AccountHomeTile", 'href="/account/security" icon={<ShieldCheck />} title="Login and security" description="Password, passkeys, devices"', v.badge ? 'badge="1"' : "")} />\n    …\n  </AccountHomeGrid>\n</AccountHome>`,
  },

  "account-switcher": {
    // A menu with no open prop: press the trigger to open it.
    render: (p) => <AccountSwitcherStage {...p} />,
    extra: [{ name: "align", kind: "select", options: ["start", "center", "end"], default: "", description: "Where the menu lines up with the trigger." }],
    stageClassName: "grid w-72 justify-items-center",
    code: (attrs) => `<${tag("AccountSwitcher", "accounts={accounts} value={value} onValueChange={setValue} onAddAccount={addAccount} onSignOutAll={signOutAll}", attrs)} />`,
  },

  "add-to-calendar": {
    render: (p) => (
      <AddToCalendar
        {...pick(p, "allDay", "ics")}
        variant={lit<"primary" | "secondary" | "outline" | "ghost">(p.variant)}
        size={lit<"sm" | "md" | "lg">(p.size)}
        providers={p.ics ? ["google", "apple", "outlook", "office365", "yahoo", "ics"] : undefined}
        event={
          p.allDay
            ? { title: "Kairos 1.0 launch", start: "2027-01-20", allDay: true, location: "Online" }
            : {
                title: "Kairos 1.0 launch",
                start: "2027-01-20T17:00:00Z",
                end: "2027-01-20T18:00:00Z",
                location: "Online",
                description: "A live walkthrough of what's new.",
                url: "https://kairos.miquelgomis.es",
              }
        }
      />
    ),
    extra: [
      { name: "size", kind: "select", options: ["sm", "md", "lg"], default: "", description: "Button size." },
      { name: "disabled", kind: "boolean", default: false },
      { name: "allDay", kind: "boolean", default: false, description: "An all-day event instead of 18:00–19:00 CET." },
      { name: "ics", kind: "boolean", default: false, description: 'Add "ics" (a file download) to providers.' },
    ],
    skip: ["icons"],
    code: (attrs, v) =>
      `<${tag("AddToCalendar", strip(attrs, "allDay", "ics"), v.ics ? 'providers={["google", "apple", "outlook", "office365", "yahoo", "ics"]}' : "")}\n  event={${
        v.allDay
          ? `{ title: "Kairos 1.0 launch", start: "2027-01-20", allDay: true, location: "Online" }`
          : `{\n    title: "Kairos 1.0 launch",\n    start: "2027-01-20T17:00:00Z",\n    end: "2027-01-20T18:00:00Z",\n    location: "Online",\n  }`
      }}\n/>`,
  },

  "auth-card": {
    render: (p) => (
      <AuthCard media={p.media as ReactNode} className="mx-auto">
        {p.brand ? (
          <AuthCardBrand>
            <Sparkles {...icon} />
            Tidewater
          </AuthCardBrand>
        ) : null}
        <AuthCardHeader>
          <AuthCardTitle as={lit<"h1" | "h2" | "h3">(p.as)}>{text(p.title)}</AuthCardTitle>
          {p.description ? <AuthCardDescription>{text(p.description)}</AuthCardDescription> : null}
        </AuthCardHeader>
        <AuthCardBody>
          <SignInForm forgotPassword={link("#forgot", "Forgot password?")} onSubmit={noop} />
        </AuthCardBody>
        {p.footer ? <AuthCardFooter>No account? {link("#sign-up", "Sign up")}</AuthCardFooter> : null}
        {p.legal ? (
          <AuthCardLegal>
            By continuing you agree to the {link("#terms", "terms")} and {link("#privacy", "privacy policy")}.
          </AuthCardLegal>
        ) : null}
      </AuthCard>
    ),
    extra: [
      { name: "title", kind: "text", default: "Welcome back", description: "AuthCardTitle." },
      { name: "description", kind: "text", default: "Sign in to manage your stays.", description: "AuthCardDescription. Empty leaves it out." },
      { name: "as", kind: "select", options: ["h1", "h2", "h3"], default: "", description: "AuthCardTitle heading level." },
      { name: "brand", kind: "boolean", default: true, description: "AuthCardBrand." },
      { name: "footer", kind: "boolean", default: true, description: "AuthCardFooter." },
      { name: "legal", kind: "boolean", default: true, description: "AuthCardLegal." },
    ],
    nodes: { media: authMedia },
    nodeCode: { media: '<img src="/cabins.jpg" alt="" className="size-full object-cover" />' },
    stageClassName: "w-[min(64rem,calc(100vw-6rem))]",
    code: (_attrs, v) =>
      `<${tag("AuthCard", v.media ? 'media={<img src="/cabins.jpg" alt="" className="size-full object-cover" />}' : "")}>${v.brand ? "\n  <AuthCardBrand><Logo /> Tidewater</AuthCardBrand>" : ""}\n  <AuthCardHeader>\n    <${tag("AuthCardTitle", v.as ? `as="${String(v.as)}"` : "")}>${text(v.title)}</AuthCardTitle>${v.description ? `\n    <AuthCardDescription>${text(v.description)}</AuthCardDescription>` : ""}\n  </AuthCardHeader>\n  <AuthCardBody>\n    <SignInForm forgotPassword={<a href="/forgot">Forgot password?</a>} onSubmit={signIn} />\n  </AuthCardBody>${v.footer ? '\n  <AuthCardFooter>No account? <a href="/sign-up">Sign up</a></AuthCardFooter>' : ""}${v.legal ? '\n  <AuthCardLegal>By continuing you agree to the <a href="/terms">terms</a> and <a href="/privacy">privacy policy</a>.</AuthCardLegal>' : ""}\n</AuthCard>`,
  },

  "button-group": {
    render: (p) => {
      const variant = lit<"primary" | "secondary" | "outline" | "ghost">(p.buttonVariant);
      const sep = p.orientation === "vertical" ? "horizontal" : "vertical";
      return (
        <ButtonGroup aria-label="Review navigation" orientation={lit<"horizontal" | "vertical">(p.orientation)}>
          <Button variant={variant} startIcon={<ChevronLeft />}>
            Previous
          </Button>
          {p.separator ? <ButtonGroupSeparator orientation={sep} /> : null}
          {p.text ? <ButtonGroupText className="tabular-nums">3 / 12</ButtonGroupText> : null}
          {p.separator && p.text ? <ButtonGroupSeparator orientation={sep} /> : null}
          <Button variant={variant} endIcon={<ChevronRight />}>
            Next
          </Button>
        </ButtonGroup>
      );
    },
    extra: [
      { name: "buttonVariant", kind: "select", options: ["primary", "secondary", "outline", "ghost"], default: "outline", description: "variant of the Buttons inside." },
      { name: "text", kind: "boolean", default: true, description: "A ButtonGroupText between the buttons." },
      { name: "separator", kind: "boolean", default: false, description: "ButtonGroupSeparator between the parts." },
    ],
    code: (attrs, v) => {
      const b = v.buttonVariant && v.buttonVariant !== "primary" ? ` variant="${String(v.buttonVariant)}"` : "";
      const sep = v.separator ? "\n  <ButtonGroupSeparator />" : "";
      return `<${tag("ButtonGroup", 'aria-label="Review navigation"', strip(attrs, "buttonVariant", "text", "separator"))}>\n  <Button${b} startIcon={<ChevronLeft />}>Previous</Button>${sep}${v.text ? `\n  <ButtonGroupText>3 / 12</ButtonGroupText>${sep}` : ""}\n  <Button${b} endIcon={<ChevronRight />}>Next</Button>\n</ButtonGroup>`;
    },
  },

  "compliance-facts": {
    render: (p) => (
      <ComplianceFacts
        label={text(p.label) || undefined}
        headquarters="CA"
        headquartersDetail="Toronto"
        dataLocation={{ countries: ["CA", "US", "JP"], provider: p.provider ? "Shared cloud provider" : undefined }}
        documents={
          p.documents
            ? [
                { label: "Privacy policy", value: "#privacy" },
                { label: "Data processing agreement", value: "#dpa" },
                { label: "Sub-processors", value: null },
                { label: "Security overview", value: false },
              ]
            : undefined
        }
        certifications={
          p.certifications
            ? [
                { name: "ISO 27001", source: "verified", verifiedAt: daysAgo(40) },
                { name: "SOC 2 Type II", source: "declared" },
              ]
            : undefined
        }
        facts={
          p.facts
            ? [
                { id: "self-hosting", label: "Self-hosting", value: false },
                { id: "license", label: "Licence", value: "Proprietary" },
                { id: "export", label: "Full data export", value: null, hint: "Not stated by the vendor." },
              ]
            : undefined
        }
      />
    ),
    extra: [
      { name: "provider", kind: "boolean", default: true, description: "dataLocation.provider." },
      { name: "documents", kind: "boolean", default: true, description: "Policies and agreements, with missing ones." },
      { name: "certifications", kind: "boolean", default: true, description: "One verified, one declared." },
      { name: "facts", kind: "boolean", default: true, description: "Yes, no, a value and an unknown." },
    ],
    stageClassName: "w-[min(36rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("ComplianceFacts", strip(attrs, "provider", "documents", "certifications", "facts"))}\n  headquarters="CA"\n  headquartersDetail="Toronto"\n  dataLocation={{ countries: ["CA", "US", "JP"]${v.provider ? ', provider: "Shared cloud provider"' : ""} }}${
        v.documents ? `\n  documents={[\n    { label: "Privacy policy", value: "/privacy" },\n    { label: "Sub-processors", value: null },\n    { label: "Security overview", value: false },\n  ]}` : ""
      }${v.certifications ? `\n  certifications={[\n    { name: "ISO 27001", source: "verified", verifiedAt },\n    { name: "SOC 2 Type II", source: "declared" },\n  ]}` : ""}${
        v.facts ? `\n  facts={[\n    { label: "Self-hosting", value: false },\n    { label: "Licence", value: "Proprietary" },\n    { label: "Full data export", value: null, hint: "Not stated by the vendor." },\n  ]}` : ""
      }\n/>`,
  },

  "connected-accounts": {
    render: (p) => {
      const n = num(p.connected, 1);
      const list: ConnectedAccount[] = [
        { id: "google", name: "Google", connected: n >= 1, account: n >= 1 ? "ines.rocha@gmail.com" : undefined, connectedAt: n >= 1 ? daysAgo(700) : undefined },
        { id: "apple", name: "Apple", connected: n >= 2, account: n >= 2 ? "ines@icloud.com" : undefined, connectedAt: n >= 2 ? daysAgo(90) : undefined, description: "Sign in with Face ID or Touch ID" },
        { id: "github", name: "GitHub", connected: n >= 3, account: n >= 3 ? "inesrocha" : undefined, connectedAt: n >= 3 ? daysAgo(12) : undefined, description: "Show your projects on your profile", signIn: false },
      ];
      return <ConnectedAccounts hasPassword={p.hasPassword === true} accounts={list} onConnect={noop} onDisconnect={noop} />;
    },
    extra: [{ name: "connected", kind: "number", default: "1", description: "How many of the three are connected (0–3)." }],
    stageClassName: "w-[min(40rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("ConnectedAccounts", strip(attrs, "connected"), "accounts={accounts} onConnect={connect} onDisconnect={disconnect}")} />`,
  },

  "copy-button": {
    render: (p) => <CopyButton {...p} value={text(p.value)} />,
    extra: [
      { name: "value", kind: "text", default: "ord_8Hk2PqLm", description: "What is copied." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { icon: <KeyRound /> },
    nodeCode: { icon: "<KeyRound />" },
    override: { label: { default: "Copy order ID" } },
  },

  "danger-zone": {
    render: (p) => (
      <div className="grid gap-4">
        {p.pending ? <PendingDeletion date={new Date(NOW + 30 * 86_400_000)} onCancel={noop} /> : null}
        <DangerZone title={text(p.title) || undefined}>
          {p.deactivate ? (
            <DangerZoneItem
              title="Deactivate account"
              description="Hide your profile and listings. Come back any time by signing in."
              action={
                <DangerConfirm
                  variant="outline"
                  label="Deactivate"
                  title="Deactivate your account?"
                  consequences={["Your profile and listings are hidden.", "Upcoming bookings stay active."]}
                  onConfirm={noop}
                />
              }
            />
          ) : null}
          <DangerZoneItem
            title="Delete account"
            description="Everything is removed 30 days after you confirm."
            action={
              <DangerConfirm
                label="Delete account"
                title="Delete your account?"
                description="You have 30 days to change your mind."
                variant={lit<"destructive" | "outline">(p.variant)}
                consequences={["Your 3 upcoming bookings are cancelled and refunded.", "Reviews you wrote stay, signed “Former guest”.", "Your €42.10 credit is lost."]}
                confirmText={text(p.confirmText) || undefined}
                disabled={p.disabled === true}
                onConfirm={noop}
              />
            }
          />
        </DangerZone>
      </div>
    ),
    extra: [
      { name: "title", kind: "text", default: "", description: "DangerZone title. Empty uses the default, “Danger zone”." },
      { name: "deactivate", kind: "boolean", default: true, description: "A second, milder item." },
      { name: "pending", kind: "boolean", default: false, description: "PendingDeletion above it, as after confirming." },
      { name: "disabled", kind: "boolean", default: false, description: "Disable the delete DangerConfirm." },
    ],
    override: {
      confirmText: { default: "ines@example.com", description: "On the delete DangerConfirm: what to type to confirm. Press it to see." },
      variant: { description: "On the delete DangerConfirm." },
    },
    skip: ["before"],
    stageClassName: "w-[min(42rem,calc(100vw-6rem))]",
    code: (_attrs, v) =>
      `${v.pending ? "<PendingDeletion date={deletesOn} onCancel={cancelDeletion} />\n" : ""}<${tag("DangerZone", v.title ? `title=${JSON.stringify(v.title)}` : "")}>${
        v.deactivate
          ? `\n  <DangerZoneItem\n    title="Deactivate account"\n    description="Hide your profile and listings. Come back any time by signing in."\n    action={<DangerConfirm variant="outline" label="Deactivate" title="Deactivate your account?" onConfirm={deactivate} />}\n  />`
          : ""
      }\n  <DangerZoneItem\n    title="Delete account"\n    description="Everything is removed 30 days after you confirm."\n    action={\n      <${tag(
        "DangerConfirm",
        'label="Delete account" title="Delete your account?"',
        v.variant && v.variant !== "destructive" ? `variant="${String(v.variant)}"` : "",
        'consequences={["Your 3 upcoming bookings are cancelled and refunded.", …]}',
        v.confirmText ? `confirmText=${JSON.stringify(v.confirmText)}` : "",
        v.disabled ? "disabled" : "",
        "onConfirm={deleteAccount}",
      )} />\n    }\n  />\n</DangerZone>`,
  },

  "data-export-request": {
    render: (p) => {
      const status = lit<"preparing" | "ready" | "failed">(p.status);
      return (
        <DataExportRequest
          estimate={text(p.estimate) || undefined}
          contents={text(p.contents) || undefined}
          current={
            status
              ? {
                  id: "x",
                  status,
                  requestedAt: minutesAgo(status === "preparing" ? 4 : 90),
                  size: status === "ready" ? 51_400_000 : undefined,
                  expiresAt: status === "ready" ? new Date(NOW + 7 * 86_400_000) : undefined,
                  href: status === "ready" ? "#download" : undefined,
                }
              : null
          }
          history={p.history ? [{ id: "h1", requestedAt: daysAgo(120), status: "expired", size: 48_200_000 }] : undefined}
          onRequest={noop}
        />
      );
    },
    extra: [
      { name: "status", kind: "select", options: ["preparing", "ready", "failed"], default: "", description: "The current export. (default) is none: the request button." },
      { name: "history", kind: "boolean", default: true, description: "An older, expired export." },
    ],
    override: {
      contents: { default: "Profile, bookings, messages, reviews and payments" },
      estimate: { default: "Usually ready within an hour" },
    },
    stageClassName: "w-[min(42rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("DataExportRequest", strip(attrs, "status", "history"), v.status ? "current={current}" : "current={null}", v.history ? "history={history}" : "", "onRequest={requestExport}")} />`,
  },

  "directory-listing-card": {
    render: (p) => {
      const layout = lit<"row" | "compact" | "card" | "mini">(p.layout) ?? "row";
      return (
        <div className={layout === "card" ? "mx-auto max-w-xs" : layout === "mini" ? "mx-auto max-w-sm rounded-2xl border border-border bg-card p-3" : undefined}>
          <DirectoryListingCard layout={layout} href={text(p.href) || undefined} rank={typeof p.rank === "number" ? p.rank : undefined} sponsored={p.sponsored === true}>
            <DirectoryListingLogo name="Northwind" />
            <DirectoryListingBody>
              <DirectoryListingHeader>
                <DirectoryListingTitle mark={p.verified ? <VerificationBadge kind="business" size="sm" label="Checked" /> : undefined}>Northwind</DirectoryListingTitle>
                {p.badges ? (
                  <DirectoryListingBadges>
                    <Badge variant="outline">Free plan</Badge>
                    <Badge variant="outline" startIcon={<Code2 />}>
                      API
                    </Badge>
                  </DirectoryListingBadges>
                ) : null}
              </DirectoryListingHeader>
              <DirectoryListingTagline>Plan sprints and client work on one shared board.</DirectoryListingTagline>
              <DirectoryListingMeta>
                <DirectoryListingMetaItem icon={<MapPin {...icon} />}>Lisbon, Portugal</DirectoryListingMetaItem>
                <DirectoryListingMetaItem icon={<Users {...icon} />}>Teams of 2–50</DirectoryListingMetaItem>
              </DirectoryListingMeta>
              {p.details ? (
                <>
                  <DirectoryListingExcerpt
                    showIn={["row", "card"]}
                    text="Boards, a timeline and time tracking in one place. Clients get read-only guest access to the boards you choose. Exports to CSV and your accounting tool."
                  />
                  <DirectoryListingFeatures showIn={["row", "card"]} items={["Boards and timeline", "Time tracking", "Client guest access", "CSV export"]} />
                </>
              ) : null}
            </DirectoryListingBody>
            <DirectoryListingAside>
              {/* A sidebar row has little room: keep its price short. A long one truncates; the name keeps 10rem. */}
              {p.price ? <DirectoryListingPrice>{layout === "mini" ? "€8 / mo" : "From €8 / user / month"}</DirectoryListingPrice> : null}
              <DirectoryListingActions>
                <VoteButton size="compact" count={412} itemName="Northwind" readOnly={layout === "mini"} />
              </DirectoryListingActions>
            </DirectoryListingAside>
          </DirectoryListingCard>
        </div>
      );
    },
    extra: [
      { name: "sponsored", kind: "boolean", default: false, description: "Marks it as paid placement; hides the rank." },
      { name: "verified", kind: "boolean", default: true, description: "A VerificationBadge as the title mark." },
      { name: "badges", kind: "boolean", default: true, description: "DirectoryListingBadges." },
      { name: "details", kind: "boolean", default: true, description: "Excerpt and features (shown in row and card)." },
      { name: "price", kind: "boolean", default: true, description: "DirectoryListingPrice (short in mini, where a long one truncates before the name does)." },
    ],
    override: { href: { default: "#northwind" }, rank: { default: "1" } },
    stageClassName: "w-[min(46rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("DirectoryListingCard", strip(attrs, "sponsored", "verified", "badges", "details", "price"), v.sponsored ? "sponsored" : "")}>\n  <DirectoryListingLogo name="Northwind" />\n  <DirectoryListingBody>\n    <DirectoryListingHeader>\n      <${tag("DirectoryListingTitle", v.verified ? 'mark={<VerificationBadge kind="business" size="sm" label="Checked" />}' : "")}>Northwind</DirectoryListingTitle>${
        v.badges ? `\n      <DirectoryListingBadges><Badge variant="outline">Free plan</Badge></DirectoryListingBadges>` : ""
      }\n    </DirectoryListingHeader>\n    <DirectoryListingTagline>Plan sprints and client work on one shared board.</DirectoryListingTagline>\n    <DirectoryListingMeta>\n      <DirectoryListingMetaItem icon={<MapPin />}>Lisbon, Portugal</DirectoryListingMetaItem>\n    </DirectoryListingMeta>${
        v.details ? `\n    <DirectoryListingExcerpt showIn={["row", "card"]} text={description} />\n    <DirectoryListingFeatures showIn={["row", "card"]} items={features} />` : ""
      }\n  </DirectoryListingBody>\n  <DirectoryListingAside>${v.price ? `\n    <DirectoryListingPrice>${v.layout === "mini" ? "€8 / mo" : "From €8 / user / month"}</DirectoryListingPrice>` : ""}\n    <DirectoryListingActions><VoteButton size="compact" count={412} itemName="Northwind" /></DirectoryListingActions>\n  </DirectoryListingAside>\n</DirectoryListingCard>`,
  },

  "domain-verification": {
    render: (p) => {
      const status = lit<"idle" | "pending" | "verified" | "failed">(p.status);
      return (
        <DomainVerification
          domain={text(p.domain) || "shop.example.com"}
          token={text(p.token) || "kx7-29fa-1c4e"}
          productName={text(p.productName) || undefined}
          titleAs={lit<"h2" | "h3" | "h4">(p.titleAs)}
          status={status}
          failureReason={status === "failed" ? "No TXT record or meta tag with the token was found." : undefined}
          lastCheckedAt={status === "failed" || status === "pending" ? minutesAgo(3) : undefined}
          methods={p.allMethods ? undefined : ["dns", "meta"]}
          onSendEmail={noop}
          onVerify={() => false}
        />
      );
    },
    extra: [
      { name: "domain", kind: "text", default: "shop.example.com" },
      { name: "token", kind: "text", default: "kx7-29fa-1c4e" },
      { name: "productName", kind: "text", default: "our store builder", description: "Who asks for the proof, in the instructions." },
      { name: "status", kind: "select", options: ["idle", "pending", "verified", "failed"], default: "", description: "Controlled status. (default) lets the component track it." },
      { name: "titleAs", kind: "select", options: ["h2", "h3", "h4"], default: "" },
      { name: "allMethods", kind: "boolean", default: true, description: "All four methods (email, meta, DNS, file); off: DNS and meta only." },
    ],
    stageClassName: "w-[min(44rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("DomainVerification", strip(attrs, "allMethods", "status"), v.allMethods ? "" : 'methods={["dns", "meta"]}', v.status ? `status="${String(v.status)}"` : "", v.status === "failed" ? "failureReason={reason}" : "", "onSendEmail={sendEmail} onVerify={verify}")} />`,
  },

  "editable-field-row": {
    render: (p) => <EditableFieldStage {...p} />,
    extra: [
      { name: "label", kind: "text", default: "Phone number" },
      { name: "value", kind: "text", default: "+34 600 123 812", description: "Empty shows emptyText." },
      { name: "open", kind: "boolean", default: false, description: "Start with the editor open." },
    ],
    nodes: { description: "For booking updates and two-step verification.", locked: "Managed by your company's SSO." },
    nodeCode: { description: '"For booking updates and two-step verification."', locked: "\"Managed by your company's SSO.\"" },
    skip: ["children"],
    stageClassName: "w-[min(40rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<EditableFieldGroup>\n  <${tag("EditableFieldRow", strip(attrs, "label", "value", "open"), `label=${JSON.stringify(text(v.label))}`, v.value ? `value=${JSON.stringify(text(v.value))}` : "", "onSave={save} onCancel={reset}")}>\n    <Field>\n      <FieldLabel>${text(v.label)}</FieldLabel>\n      <Input value={draft} onChange={(e) => setDraft(e.target.value)} />\n    </Field>\n  </EditableFieldRow>\n</EditableFieldGroup>`,
  },

  "email-kit": {
    render: (p) => <EmailKitStage {...p} />,
    extra: [
      { name: "subject", kind: "text", default: "Sign in to Brightloop", description: "EmailLayout subject." },
      { name: "heading", kind: "text", default: "Sign in to Brightloop", description: "EmailHeading." },
      { name: "buttonVariant", kind: "select", options: ["primary", "outline"], default: "", description: "EmailButton variant." },
      { name: "fullWidth", kind: "boolean", default: false, description: "EmailButton fullWidth." },
      { name: "facts", kind: "boolean", default: true, description: "An EmailSection with EmailFacts." },
      { name: "sectionTone", kind: "select", options: ["default", "raised"], default: "", description: "EmailSection tone." },
      { name: "calloutTone", kind: "select", options: ["info", "success", "warning", "danger"], default: "", description: "EmailCallout tone. (default) leaves the callout out." },
      { name: "dir", kind: "select", options: ["ltr", "rtl"], default: "", description: "EmailLayout dir." },
    ],
    stageClassName: "w-[min(60rem,calc(100vw-6rem))]",
    code: (_attrs, v) =>
      `const { html, text } = await renderEmail(\n  <${tag(
        "EmailLayout",
        `subject=${JSON.stringify(text(v.subject))}`,
        'brand={{ name: "Brightloop", href: "https://brightloop.example" }}',
        v.dir ? `dir="${String(v.dir)}"` : "",
        'footer={<EmailFooter reason="…" company="Brightloop GmbH" address="…" />}',
      )}>\n    <EmailHeading>${text(v.heading)}</EmailHeading>\n    <EmailText>Use the button to sign in on this device.</EmailText>\n    <${tag("EmailButton", 'href="https://brightloop.example/auth/link"', v.buttonVariant ? `variant="${String(v.buttonVariant)}"` : "", v.fullWidth ? "fullWidth" : "")}>Sign in</EmailButton>${
        v.facts
          ? `\n    <${tag("EmailSection", v.sectionTone ? `tone="${String(v.sectionTone)}"` : "")}>\n      <EmailFacts rows={[{ label: "Requested from", value: "Safari on macOS" }]} />\n    </EmailSection>`
          : ""
      }${v.calloutTone ? `\n    <EmailCallout tone="${String(v.calloutTone)}">Did not ask for this? You can ignore this email.</EmailCallout>` : ""}\n  </EmailLayout>,\n);`,
  },

  "email-preview": {
    render: (p) => <EmailPreviewStage {...p} />,
    extra: [
      { name: "subject", kind: "text", default: "Sign in to Brightloop" },
      { name: "from", kind: "text", default: "Brightloop <hello@brightloop.example>" },
      { name: "preheader", kind: "text", default: "Your sign-in link works once and expires in 15 minutes." },
      { name: "withText", kind: "boolean", default: true, description: "Pass text: adds the plain-text view." },
    ],
    skip: ["html", "text"],
    stageClassName: "w-[min(60rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("EmailPreview", "html={html}", v.withText ? "text={text}" : "", strip(attrs, "withText"))} />`,
  },

  "emoji-reactions": {
    render: (p) => <EmojiReactions {...p} defaultReactions={reactions} />,
    extra: [{ name: "addable", kind: "boolean", default: true, description: "The add-reaction button." }],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("EmojiReactions", "defaultReactions={reactions}", attrs)} />`,
  },

  fab: {
    // The frame has a transform, so a fixed FAB sits in the frame's corner instead of the window's.
    render: (p) => {
      const placement = lit<"bottom-end" | "bottom-start" | "bottom-center">(p.placement) ?? "bottom-end";
      const label = text(p.label);
      return (
        <div className="relative h-80 overflow-hidden rounded-2xl border border-border bg-background [transform:translateZ(0)]">
          <div className="grid gap-3 p-5">
            <p className="font-display text-heading-4">Messages</p>
            {["Marta Vidal", "Theo Laurent", "Ana Prieto"].map((n) => (
              <div key={n} className="grid gap-1 rounded-xl border border-border bg-card p-3">
                <p className="text-body-sm font-semibold">{n}</p>
                <p className="text-caption text-muted-foreground">Thanks, see you at check-in.</p>
              </div>
            ))}
          </div>
          <Fab
            disabled={p.disabled === true}
            label={label || undefined}
            aria-label={label ? undefined : "Chat with us"}
            icon={p.icon as ReactNode}
            tone={lit<"primary" | "secondary">(p.tone)}
            position={lit<"fixed" | "static">(p.position)}
            placement={placement}
            className={p.position === "static" ? `absolute bottom-4 ${placementClass[placement]}` : undefined}
          />
        </div>
      );
    },
    extra: [
      { name: "label", kind: "text", default: "Chat with us", description: "Visible text makes it an extended FAB. Empty: icon only, with aria-label." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { icon: <MessageCircle /> },
    nodeCode: { icon: "<MessageCircle />" },
    override: { icon: { default: true } },
    skip: ["asChild"],
    stageClassName: "w-[min(26rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("Fab", v.label ? "" : 'aria-label="Chat with us"', strip(attrs, "icon"), v.icon ? "icon={<MessageCircle />}" : "")} />`,
  },

  "forgot-password-form": {
    render: (p) => <ForgotPasswordForm sent={p.sent === true} back={p.back as ReactNode} defaultEmail={text(p.defaultEmail) || undefined} onSubmit={noop} />,
    extra: [{ name: "defaultEmail", kind: "text", default: "ines@example.com", description: "Prefilled email; the sent state names it." }],
    nodes: { back: link("#sign-in", "Back to sign in") },
    nodeCode: { back: '<a href="/sign-in">Back to sign in</a>' },
    override: { back: { default: true } },
    stageClassName: "w-[min(24rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("ForgotPasswordForm", strip(attrs, "back"), v.back ? 'back={<a href="/sign-in">Back to sign in</a>}' : "", "onSubmit={sendResetLink}")} />`,
  },

  "identity-verification-flow": {
    render: (p) => (
      <IdentityVerificationFlow
        provider={text(p.provider) || undefined}
        selfie={p.selfie === true}
        status={lit<"pending" | "verified" | "rejected">(p.status) ?? null}
        rejectionReason={p.status === "rejected" ? "The photo of the back was too blurry to read." : undefined}
        onRetry={noop}
        onSubmit={noop}
      />
    ),
    extra: [
      { name: "selfie", kind: "boolean", default: true, description: "Ask for a selfie after the document." },
      { name: "status", kind: "select", options: ["pending", "verified", "rejected"], default: "", description: "After submitting. (default) shows the flow." },
    ],
    override: { provider: { default: "Veriff" } },
    stageClassName: "w-[min(34rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("IdentityVerificationFlow", strip(attrs, "selfie", "status"), v.selfie ? "" : "selfie={false}", v.status ? `status="${String(v.status)}"` : "", v.status === "rejected" ? "rejectionReason={reason} onRetry={retry}" : "", "onSubmit={submit}")} />`,
  },

  "invite-members": {
    render: (p) => (
      <InviteMembers
        {...pick(p, "domains")}
        roles={roles}
        defaultRole="editor"
        allowedDomains={p.domains ? ["tidewater.es"] : undefined}
        existing={["ines@tidewater.es"]}
        onInvite={noop}
      />
    ),
    extra: [{ name: "domains", kind: "boolean", default: true, description: "allowedDomains: warn about addresses outside tidewater.es." }],
    override: { seatsLeft: { default: "3" } },
    stageClassName: "w-[min(42rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("InviteMembers", 'roles={roles} defaultRole="editor"', v.domains ? 'allowedDomains={["tidewater.es"]}' : "", strip(attrs, "domains"), "onInvite={invite}")} />`,
  },

  "magic-link-sent": {
    render: (p) => <MagicLinkSent {...pick(p, "changeEmail")} email={text(p.email) || "ines.rocha@example.com"} onResend={noop} onChangeEmail={p.changeEmail ? noop : undefined} />,
    extra: [{ name: "changeEmail", kind: "boolean", default: true, description: "Pass onChangeEmail: a link to use another address." }],
    override: { email: { default: "ines.rocha@example.com" }, expiresIn: { default: "15 minutes" } },
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("MagicLinkSent", strip(attrs, "changeEmail"), "onResend={resend}", v.changeEmail ? "onChangeEmail={changeEmail}" : "")} />`,
  },

  "members-list": {
    render: (p) => (
      <MembersList
        members={p.invites ? members : members.filter((m) => !m.status)}
        roles={roles}
        searchable={p.searchable ? true : undefined}
        onRoleChange={noop}
        onRemove={noop}
        onResendInvite={noop}
        onRevokeInvite={noop}
        onTransferOwnership={noop}
      />
    ),
    extra: [
      { name: "invites", kind: "boolean", default: true, description: "A pending and an expired invite." },
      { name: "searchable", kind: "boolean", default: false, description: "Force the search box. Off: shown above 8 members." },
    ],
    stageClassName: "w-[min(52rem,calc(100vw-6rem))]",
    code: (_attrs, v) =>
      `<${tag("MembersList", "members={members} roles={roles}", v.searchable ? "searchable" : "", "onRoleChange={changeRole} onRemove={remove} onResendInvite={resend} onRevokeInvite={revoke}")} />`,
  },

  "notification-preferences": {
    render: (p) => (
      <NotificationPreferences
        groups={p.marketing ? [...notificationGroups, marketingGroup] : notificationGroups}
        defaultValue={{ messages: ["email", "push", "sms"], reminders: ["push"], deals: ["email"], news: ["email"], receipts: ["push"] }}
        unsubscribeAll={p.unsubscribeAll === true}
      />
    ),
    extra: [{ name: "marketing", kind: "boolean", default: true, description: "A group of marketing topics." }],
    override: { unsubscribeAll: { default: true, description: "The unsubscribe-from-marketing switch (needs marketing topics)." } },
    stageClassName: "w-[min(52rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("NotificationPreferences", "groups={groups} value={value} onValueChange={setValue}", strip(attrs, "marketing"))} />`,
  },

  "org-switcher": {
    // A menu with no open prop: press the trigger to open it.
    render: (p) => <OrgSwitcherStage {...p} />,
    extra: [
      { name: "count", kind: "number", default: "3", description: "How many organizations (1–6). Search shows above 5." },
      { name: "create", kind: "boolean", default: true, description: "Pass onCreate: a create item." },
      { name: "createLabel", kind: "text", default: "" },
      { name: "searchable", kind: "boolean", default: false, description: "Force the search box. Off: shown above 5." },
      { name: "align", kind: "select", options: ["start", "center", "end"], default: "" },
    ],
    override: { noun: { default: "workspace" } },
    stageClassName: "grid w-64 justify-items-center",
    code: (attrs, v) => `<${tag("OrgSwitcher", "organizations={organizations} value={value} onValueChange={setValue}", v.create ? "onCreate={create}" : "", strip(attrs, "count", "create"))} />`,
  },

  "otp-verification": {
    render: (p) => (
      <OtpVerification
        {...pick(p, "locked")}
        lockedUntil={p.locked ? new Date(Date.UTC(2099, 0, 1, 9, 30)) : undefined}
        onVerify={noop}
        onResend={noop}
        onUseAnotherMethod={noop}
      />
    ),
    extra: [{ name: "locked", kind: "boolean", default: false, description: "lockedUntil a future time: too many attempts." }],
    override: { destination: { default: "•• ••• 812" }, attemptsLeft: { default: "2" } },
    skip: ["autoFocus"],
    stageClassName: "w-[min(24rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("OtpVerification", strip(attrs, "locked"), v.locked ? "lockedUntil={lockedUntil}" : "", "onVerify={verify} onResend={resend} onUseAnotherMethod={useAnother}")} />`,
  },

  "passkey-button": {
    render: (p) => (
      <PasskeyButton
        {...p}
        variant={lit<"primary" | "secondary" | "outline" | "ghost">(p.variant)}
        size={lit<"sm" | "md" | "lg">(p.size)}
        icon={p.icon as ReactNode}
        conditionalHint={p.conditionalHint ? undefined : false}
        onPasskey={noop}
      />
    ),
    extra: [
      { name: "variant", kind: "select", options: ["primary", "secondary", "outline", "ghost"], default: "", description: "Button variant." },
      { name: "size", kind: "select", options: ["sm", "md", "lg"], default: "", description: "Button size." },
      { name: "disabled", kind: "boolean", default: false },
      { name: "conditionalHint", kind: "boolean", default: true, description: "On: the component's default (the autofill hint in sign-in mode only). Off: conditionalHint={false}." },
    ],
    nodes: { icon: <KeyRound /> },
    nodeCode: { icon: "<KeyRound />" },
    stageClassName: "w-[min(24rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("PasskeyButton", strip(attrs, "conditionalHint"), v.conditionalHint ? "" : "conditionalHint={false}", "onPasskey={usePasskey}")} />`,
  },

  "passkey-manager": {
    render: (p) => <PasskeyManager passkeys={passkeys.slice(0, Math.max(0, num(p.count, 2)))} canRemoveLast={p.canRemoveLast !== false} onAdd={noop} onRename={noop} onRemove={noop} />,
    extra: [{ name: "count", kind: "number", default: "2", description: "How many passkeys (0–3)." }],
    stageClassName: "w-[min(42rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("PasskeyManager", "passkeys={passkeys}", strip(attrs, "count"), "onAdd={add} onRename={rename} onRemove={remove}")} />`,
  },

  "permissions-matrix": {
    render: (p) => (
      <PermissionsMatrix
        roles={[
          { id: "owner", label: "Owner", locked: p.locked === true },
          { id: "admin", label: "Admin", inherits: p.inherits ? "editor" : undefined },
          { id: "editor", label: "Editor", inherits: p.inherits ? "viewer" : undefined },
          { id: "viewer", label: "Viewer" },
        ]}
        groups={[
          { id: "listings", label: "Listings", permissions: [{ id: "listings.view", label: "View" }, { id: "listings.edit", label: "Edit" }, { id: "listings.delete", label: "Delete" }] },
          { id: "bookings", label: "Bookings", permissions: [{ id: "bookings.view", label: "View" }, { id: "bookings.refund", label: "Refund", description: "Up to the full amount" }, { id: "bookings.export", label: "Export" }] },
          { id: "billing", label: "Billing", permissions: [{ id: "billing.view", label: "View invoices" }, { id: "billing.manage", label: "Change plan" }] },
        ]}
        defaultValue={{
          "listings.view": ["viewer"],
          "bookings.view": ["viewer"],
          "listings.edit": ["editor"],
          "bookings.refund": ["admin"],
          "listings.delete": ["admin"],
          ...(p.changed ? { "bookings.export": ["editor"] } : {}),
        }}
        savedValue={p.changed ? { "listings.view": ["viewer"], "bookings.view": ["viewer"], "listings.edit": ["editor"], "bookings.refund": ["admin"], "listings.delete": ["admin"] } : undefined}
        onSave={noop}
        onDiscard={noop}
      />
    ),
    extra: [
      { name: "locked", kind: "boolean", default: true, description: "The Owner column can't be changed." },
      { name: "inherits", kind: "boolean", default: true, description: "Admin inherits Editor, Editor inherits Viewer." },
      { name: "changed", kind: "boolean", default: false, description: "An unsaved change against savedValue: shows the review bar." },
    ],
    stageClassName: "w-[min(60rem,calc(100vw-6rem))]",
    code: (_attrs, v) =>
      `<PermissionsMatrix\n  roles={[\n    { id: "owner", label: "Owner"${v.locked ? ", locked: true" : ""} },\n    { id: "admin", label: "Admin"${v.inherits ? ', inherits: "editor"' : ""} },\n    { id: "editor", label: "Editor"${v.inherits ? ', inherits: "viewer"' : ""} },\n    { id: "viewer", label: "Viewer" },\n  ]}\n  groups={groups}\n  value={value}\n  onValueChange={setValue}${v.changed ? "\n  savedValue={saved}" : ""}\n  onSave={save}\n/>`,
  },

  "profile-card": {
    render: (p) => (
      <ProfileCard
        variant={lit<"card" | "header">(p.variant)}
        name={text(p.name)}
        title={text(p.title) || undefined}
        badges={p.badges as ReactNode}
        about={p.about as ReactNode}
        actions={p.actions as ReactNode}
        stats={p.stats ? [{ label: "Reviews", value: 214 }, { label: "Rating", value: "4.94" }, { label: "Years hosting", value: 6 }] : undefined}
        location={p.facts ? "Llanes, Spain" : undefined}
        languages={p.facts ? ["Spanish", "English", "French"] : undefined}
        joined={p.facts ? "Joined in 2019" : undefined}
        onReport={p.report ? noop : undefined}
      />
    ),
    extra: [
      { name: "name", kind: "text", default: "Marta Vidal" },
      { name: "title", kind: "text", default: "Superhost · Hosting for 6 years" },
      { name: "stats", kind: "boolean", default: true },
      { name: "facts", kind: "boolean", default: true, description: "location, languages and joined." },
      { name: "report", kind: "boolean", default: false, description: "Pass onReport: a report link." },
    ],
    nodes: {
      badges: (
        <>
          <VerificationBadge kind="identity" />
          <VerificationBadge kind="email" />
        </>
      ),
      about: "I restore old fishermen's cabins along the coast and love telling guests where the tide pools are.",
      actions: <Button variant="secondary">Message Marta</Button>,
    },
    nodeCode: {
      badges: '<><VerificationBadge kind="identity" /><VerificationBadge kind="email" /></>',
      about: "\"I restore old fishermen's cabins along the coast…\"",
      actions: '<Button variant="secondary">Message Marta</Button>',
    },
    override: { badges: { default: true }, about: { default: true }, actions: { default: true } },
    stageClassName: "w-[min(40rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag(
        "ProfileCard",
        strip(attrs, "stats", "facts", "report", "badges", "about", "actions"),
        v.badges ? 'badges={<><VerificationBadge kind="identity" /><VerificationBadge kind="email" /></>}' : "",
        v.stats ? "stats={stats}" : "",
        v.facts ? 'location="Llanes, Spain" languages={["Spanish", "English", "French"]} joined="Joined in 2019"' : "",
        v.about ? "about={about}" : "",
        v.actions ? 'actions={<Button variant="secondary">Message Marta</Button>}' : "",
        v.report ? "onReport={report}" : "",
      )} />`,
  },

  "profile-completeness": {
    render: (p) => {
      const done = Math.max(0, num(p.done, 2));
      const items = [
        { id: "email", label: "Confirm your email" },
        { id: "bio", label: "Write a short bio" },
        { id: "photo", label: "Add a profile photo", actionLabel: "Add photo" },
        { id: "phone", label: "Verify your phone", actionLabel: "Verify" },
        { id: "id", label: "Verify your identity", actionLabel: "Start", weight: 2 },
      ].map((item, i) => ({ ...item, done: i < done, onClick: noop }));
      return <ProfileCompleteness title={text(p.title) || undefined} description={text(p.description) || undefined} dismissible={p.dismissible === true} items={items} onDismiss={noop} />;
    },
    extra: [
      { name: "title", kind: "text", default: "", description: "Empty uses the default title." },
      { name: "description", kind: "text", default: "Hosts accept complete profiles faster." },
      { name: "done", kind: "number", default: "2", description: "How many of the five steps are done." },
    ],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("ProfileCompleteness", strip(attrs, "done"), "items={items} onDismiss={dismiss}")} />`,
  },

  "reauth-dialog": {
    // Modal: press the trigger to open it.
    render: (p) => {
      const methods = (["password", "otp", "passkey"] as const).filter((m) => p[m]);
      return (
        <ReauthDialog
          action={text(p.action)}
          email={text(p.email) || undefined}
          otpDestination={text(p.otpDestination) || undefined}
          methods={methods.length ? methods : undefined}
          trigger={
            <Button variant="outline" startIcon={<Lock />}>
              Change payout account
            </Button>
          }
          onConfirm={noop}
        />
      );
    },
    extra: [
      { name: "password", kind: "boolean", default: true, description: "methods: password." },
      { name: "otp", kind: "boolean", default: true, description: "methods: a code from an app." },
      { name: "passkey", kind: "boolean", default: true, description: "methods: passkey." },
    ],
    override: { action: { default: "change your payout account", description: "Press the button to open the dialog." }, email: { default: "ines@example.com" } },
    skip: ["trigger"],
    code: (attrs, v) => {
      const methods = ["password", "otp", "passkey"].filter((m) => v[m]);
      return `<${tag("ReauthDialog", strip(attrs, "password", "otp", "passkey"), methods.length ? `methods={${JSON.stringify(methods).replace(/,/g, ", ")}}` : "", 'trigger={<Button variant="outline" startIcon={<Lock />}>Change payout account</Button>}', "onConfirm={confirm}")} />`;
    },
  },

  "reset-password-form": {
    render: (p) => <ResetPasswordForm email={text(p.email) || undefined} expired={p.expired === true} done={p.done as ReactNode} onSubmit={noop} onRequestNewLink={noop} />,
    nodes: { done: <Button>Sign in</Button> },
    nodeCode: { done: "<Button>Sign in</Button>" },
    override: { email: { default: "ines@example.com" } },
    stageClassName: "w-[min(24rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("ResetPasswordForm", attrs, "onSubmit={setPassword} onRequestNewLink={requestLink}")} />`,
  },

  "session-list": {
    render: (p) => <SessionList {...pick(p, "count")} sessions={sessions.slice(0, Math.max(1, num(p.count, 3)))} onRevoke={noop} onRevokeOthers={noop} />,
    extra: [{ name: "count", kind: "number", default: "3", description: "How many sessions (1–4)." }],
    stageClassName: "w-[min(44rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("SessionList", "sessions={sessions}", strip(attrs, "count"), "onRevoke={revoke} onRevokeOthers={revokeOthers}")} />`,
  },

  "settings-nav": {
    render: (p) => <SettingsNav groups={settingsGroups(p.icons !== false, p.badges === true)} value={text(p.value) || undefined} onValueChange={noop} searchable={p.searchable ? true : undefined} />,
    extra: [
      { name: "value", kind: "select", options: ["personal", "security", "notifications", "payments", "members", "privacy", "danger"], default: "security", description: "The current page." },
      { name: "icons", kind: "boolean", default: true },
      { name: "badges", kind: "boolean", default: true, description: "A badge on Payments." },
      { name: "searchable", kind: "boolean", default: false, description: "Force the search box. Off: shown above 8 items." },
    ],
    stageClassName: "w-64",
    code: (_attrs, v) => `<${tag("SettingsNav", "groups={groups}", v.value ? `value="${String(v.value)}"` : "", "onValueChange={setPage}", v.searchable ? "searchable" : "")} />`,
  },

  "settings-section": {
    render: (p) => (
      <SettingsSection layout={lit<"split" | "stacked">(p.layout)} title={text(p.title) || undefined} description={text(p.description) || undefined}>
        <SettingsCard dirty={p.dirty === true} saving={p.saving === true} hint={text(p.hint) || undefined} onSave={noop} onDiscard={noop}>
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input defaultValue="Tidewater Cabins" />
          </Field>
          <Field>
            <FieldLabel>Address</FieldLabel>
            <Input defaultValue="tidewater" />
          </Field>
        </SettingsCard>
      </SettingsSection>
    ),
    extra: [
      { name: "title", kind: "text", default: "Workspace" },
      { name: "description", kind: "text", default: "The name and address your guests see." },
      { name: "hint", kind: "text", default: "Changes apply to every listing.", description: "SettingsCard hint." },
      { name: "dirty", kind: "boolean", default: false, description: "SettingsCard dirty: enables save and discard." },
      { name: "saving", kind: "boolean", default: false, description: "SettingsCard saving." },
    ],
    stageClassName: "w-[min(52rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("SettingsSection", strip(attrs, "hint", "dirty", "saving"))}>\n  <${tag("SettingsCard", v.dirty ? "dirty" : "dirty={dirty}", v.saving ? "saving" : "", v.hint ? `hint=${JSON.stringify(v.hint)}` : "", "onSave={save} onDiscard={discard}")}>\n    <Field>\n      <FieldLabel>Name</FieldLabel>\n      <Input value={name} onChange={(e) => setName(e.target.value)} />\n    </Field>\n  </SettingsCard>\n</SettingsSection>`,
  },

  "sign-in-form": {
    render: (p) => <SignInForm {...p} error={text(p.error) || undefined} onSubmit={noop} />,
    extra: [{ name: "error", kind: "text", default: "", description: "A form-level error, as after a failed attempt." }],
    nodes: {
      forgotPassword: link("#forgot", "Forgot password?"),
      social: <SocialLoginButtons layout="row" providers={providers.slice(0, 3)} onSelect={noop} />,
      alternatives: <PasskeyButton onPasskey={noop} />,
    },
    nodeCode: {
      forgotPassword: '<a href="/forgot">Forgot password?</a>',
      social: '<SocialLoginButtons layout="row" providers={providers} onSelect={signInWith} />',
      alternatives: "<PasskeyButton onPasskey={signInWithPasskey} />",
    },
    override: { forgotPassword: { default: true } },
    stageClassName: "w-[min(24rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("SignInForm", strip(attrs, "forgotPassword"), v.forgotPassword ? 'forgotPassword={<a href="/forgot">Forgot password?</a>}' : "", "onSubmit={signIn}")} />`,
  },

  "sign-up-form": {
    render: (p) => <SignUpForm {...p} submitLabel={text(p.submitLabel) || undefined} onSubmit={noop} />,
    extra: [{ name: "submitLabel", kind: "text", default: "", description: "Empty uses the default label." }],
    nodes: {
      terms: (
        <>
          I agree to the {link("#terms", "terms of service")} and {link("#privacy", "privacy policy")}.
        </>
      ),
      marketing: "Send me travel ideas and offers. Unsubscribe any time.",
      social: <SocialLoginButtons layout="row" providers={providers.slice(0, 3)} onSelect={noop} />,
    },
    nodeCode: {
      terms: '<>I agree to the <a href="/terms">terms of service</a>.</>',
      marketing: '"Send me travel ideas and offers. Unsubscribe any time."',
      social: '<SocialLoginButtons layout="row" providers={providers} onSelect={signUpWith} />',
    },
    override: { terms: { default: true } },
    stageClassName: "w-[min(24rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("SignUpForm", strip(attrs, "terms"), v.terms ? 'terms={<>I agree to the <a href="/terms">terms of service</a>.</>}' : "", "onSubmit={signUp}")} />`,
  },

  "social-login-buttons": {
    render: (p) => {
      const n = Math.min(providers.length, Math.max(1, num(p.count, 4)));
      return (
        <SocialLoginButtons
          layout={lit<"stack" | "grid" | "row">(p.layout)}
          size={lit<"md" | "lg">(p.size)}
          providers={providers.slice(0, n).map((x, i) => ({ ...x, lastUsed: p.lastUsed === true && i === 0, disabled: p.disabledOne === true && i === n - 1 && n > 1 }))}
          pendingId={p.pending ? "apple" : null}
          onSelect={noop}
        />
      );
    },
    extra: [
      { name: "count", kind: "number", default: "4", description: "How many providers (1–6)." },
      { name: "lastUsed", kind: "boolean", default: true, description: "Mark Google as last used." },
      { name: "pending", kind: "boolean", default: false, description: 'pendingId="apple": Apple is redirecting.' },
      { name: "disabledOne", kind: "boolean", default: false, description: "Disable the last provider." },
    ],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("SocialLoginButtons", "providers={providers}", strip(attrs, "count", "lastUsed", "pending", "disabledOne"), v.pending ? 'pendingId="apple"' : "", "onSelect={signInWith}")} />`,
  },

  "sso-domain-prompt": {
    // redirect is off: on the stage nothing may leave the page.
    render: (p) => <SsoDomainPrompt mode={lit<"email" | "slug">(p.mode)} slugSuffix={text(p.slugSuffix) || undefined} back={p.back as ReactNode} redirect={false} onSubmit={noop} />,
    nodes: { back: link("#sign-in", "Back to sign in") },
    nodeCode: { back: '<a href="/sign-in">Back to sign in</a>' },
    override: { back: { default: true }, slugSuffix: { default: ".tidewater.app", description: "With mode=slug: shown after the field." } },
    skip: ["redirect"],
    stageClassName: "w-[min(24rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("SsoDomainPrompt", strip(attrs, "back"), v.back ? 'back={<a href="/sign-in">Back to sign in</a>}' : "", "onSubmit={detectSso}")} />`,
  },

  "toggle-group": {
    render: (p) => {
      const iconOnly = p.icons === true;
      const items = [
        { value: "bold", label: "Bold", Icon: Bold },
        { value: "italic", label: "Italic", Icon: Italic },
        { value: "underline", label: "Underline", Icon: Underline },
      ];
      const children = items.map(({ value, label, Icon }) => (
        <ToggleGroupItem key={value} value={value} aria-label={iconOnly ? label : undefined} disabled={p.disabled === true && value === "underline"}>
          <Icon aria-hidden />
          {iconOnly ? null : label}
        </ToggleGroupItem>
      ));
      const common = {
        "aria-label": "Text style",
        variant: lit<"default" | "outline">(p.variant),
        size: lit<"sm" | "md" | "lg">(p.size),
        attached: p.attached !== false,
      };
      return p.type === "multiple" ? (
        <ToggleGroup type="multiple" defaultValue={["bold", "italic"]} {...common}>
          {children}
        </ToggleGroup>
      ) : (
        <ToggleGroup type="single" defaultValue="bold" {...common}>
          {children}
        </ToggleGroup>
      );
    },
    extra: [
      { name: "icons", kind: "boolean", default: false, description: "Icon-only items, named with aria-label." },
      { name: "disabled", kind: "boolean", default: false, description: "Disable the last item." },
    ],
    override: { type: { default: "single" } },
    code: (attrs, v) =>
      `<${tag("ToggleGroup", strip(attrs, "icons", "disabled"), v.type === "multiple" ? 'defaultValue={["bold", "italic"]}' : 'defaultValue="bold"', 'aria-label="Text style"')}>\n  <ToggleGroupItem value="bold"${v.icons ? ' aria-label="Bold"><Bold />' : "><Bold /> Bold"}</ToggleGroupItem>\n  <ToggleGroupItem value="italic"${v.icons ? ' aria-label="Italic"><Italic />' : "><Italic /> Italic"}</ToggleGroupItem>\n  <ToggleGroupItem value="underline"${v.disabled ? " disabled" : ""}${v.icons ? ' aria-label="Underline"><Underline />' : "><Underline /> Underline"}</ToggleGroupItem>\n</ToggleGroup>`,
  },

  "two-factor-setup": {
    render: (p) => (
      <TwoFactorSetup
        methods={
          p.methods
            ? [
                { id: "app", label: "Authenticator app", description: "Codes from 1Password, Google Authenticator or Authy.", icon: <ShieldCheck {...icon} />, recommended: true },
                { id: "passkey", label: "Passkey", description: "Your fingerprint, face or screen lock.", icon: <KeyRound {...icon} /> },
              ]
            : undefined
        }
        secret={text(p.secret) || "JBSWY3DPEHPK3PXPJBSWY3DP"}
        qr={p.qr as ReactNode}
        accountLabel={text(p.accountLabel) || undefined}
        recoveryCodes={["7KQ2-9XHD", "M4TR-2PLW", "C8VN-5QJZ", "H3FA-8RKE", "W6YB-1MSD", "P9GU-4NTC", "E2LX-7HVQ", "Z5JM-3BWA"]}
        onVerify={noop}
        onCancel={p.cancel ? noop : undefined}
      />
    ),
    extra: [
      { name: "methods", kind: "boolean", default: false, description: "Start with a choice of methods." },
      { name: "accountLabel", kind: "text", default: "Tidewater (ines@example.com)", description: "The name the authenticator app shows." },
      { name: "cancel", kind: "boolean", default: true, description: "Pass onCancel." },
    ],
    nodes: { qr: fakeQr },
    nodeCode: { qr: "<QrCode value={otpauthUrl} />" },
    override: { secret: { default: "JBSWY3DPEHPK3PXPJBSWY3DP" }, qr: { default: true } },
    stageClassName: "w-[min(36rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("TwoFactorSetup", strip(attrs, "methods", "cancel", "qr"), v.methods ? "methods={methods}" : "", v.qr ? "qr={<QrCode value={otpauthUrl} />}" : "", "recoveryCodes={codes} onVerify={verify}", v.cancel ? "onCancel={cancel}" : "")} />`,
  },

  "user-menu": {
    // A menu with no open prop: press the trigger to open it.
    render: (p) => (
      <UserMenu
        trigger={lit<"avatar" | "full">(p.trigger)}
        align={lit<"start" | "center" | "end">(p.align)}
        user={{ name: text(p.name) || "Ines Rocha", email: text(p.email) || undefined }}
        showTheme={p.showTheme === true}
        language={p.language ? { value: "en", options: [{ value: "en", label: "English" }, { value: "es", label: "Español" }], onValueChange: noop } : undefined}
        onSignOut={noop}
      >
        {p.children as ReactNode}
      </UserMenu>
    ),
    extra: [
      { name: "name", kind: "text", default: "Ines Rocha", description: "user.name." },
      { name: "email", kind: "text", default: "ines@example.com", description: "user.email." },
      { name: "showTheme", kind: "boolean", default: true, description: "A theme switcher in the menu." },
      { name: "language", kind: "boolean", default: true, description: "A language switcher in the menu." },
      { name: "align", kind: "select", options: ["start", "center", "end"], default: "" },
    ],
    nodes: {
      children: (
        <>
          <DropdownMenuItem>
            <User {...icon} /> Profile
          </DropdownMenuItem>
          <DropdownMenuItem>
            <Settings {...icon} /> Account settings
          </DropdownMenuItem>
        </>
      ),
    },
    nodeCode: { children: "…" },
    override: { children: { default: true, description: "Your own items (DropdownMenuItem). Press the trigger to open the menu." } },
    stageClassName: "grid w-64 justify-items-center",
    code: (attrs, v) =>
      `<${tag("UserMenu", `user={{ name: ${JSON.stringify(text(v.name))}${v.email ? `, email: ${JSON.stringify(text(v.email))}` : ""} }}`, strip(attrs, "name", "email", "language", "children"), v.language ? "language={language}" : "", "onSignOut={signOut}")}>${
        v.children ? "\n  <DropdownMenuItem><User /> Profile</DropdownMenuItem>\n  <DropdownMenuItem><Settings /> Account settings</DropdownMenuItem>\n" : ""
      }</UserMenu>`,
  },

  "verification-badge": {
    render: (p) => (
      <VerificationBadge
        {...pick(p, "levels", "dated")}
        icon={p.icon as ReactNode}
        details={p.details as ReactNode}
        verifiedAt={p.dated ? daysAgo(300) : undefined}
        level={p.levels ? 2 : undefined}
        of={p.levels ? 3 : undefined}
        levelName={p.levels ? "Business checked" : undefined}
        now={new Date(NOW)}
      />
    ),
    extra: [
      { name: "dated", kind: "boolean", default: true, description: "verifiedAt: when it was checked." },
      { name: "levels", kind: "boolean", default: false, description: "level 2 of 3, “Business checked”." },
    ],
    nodes: { icon: <Sparkles />, details: "Government ID and a selfie, matched by Veriff." },
    nodeCode: { icon: "<Sparkles />", details: '"Government ID and a selfie, matched by Veriff."' },
    override: { details: { default: true } },
    code: (attrs, v) =>
      `<${tag("VerificationBadge", strip(attrs, "levels", "dated", "details"), v.details ? 'details="Government ID and a selfie, matched by Veriff."' : "", v.dated ? "verifiedAt={verifiedAt}" : "", v.levels ? 'level={2} of={3} levelName="Business checked"' : "")} />`,
  },

  "vote-button": {
    render: (p) => <VoteButton {...p} count={num(p.count, 0)} />,
    extra: [{ name: "defaultPressed", kind: "boolean", default: false, description: "Already voted." }],
    nodes: { icon: <Flame strokeWidth={1.75} /> },
    nodeCode: { icon: "<Flame />" },
    override: { count: { default: "128" }, itemName: { default: "Northwind" } },
    skip: ["locale"],
  },
};
