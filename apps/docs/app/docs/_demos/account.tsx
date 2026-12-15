"use client";

import * as React from "react";
import type { ComponentType } from "react";
import {
  Bell,
  CreditCard,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Settings,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  User,
  Users,
} from "lucide-react";
import {
  AccountHome,
  AccountHomeCard,
  AccountHomeGrid,
  AccountHomeSection,
  AccountHomeTile,
  AccountSwitcher,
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
  Button,
  CheckboxMatrix,
  ConnectedAccounts,
  DangerConfirm,
  DangerZone,
  DangerZoneItem,
  DataExportRequest,
  DropdownMenuItem,
  EditableFieldGroup,
  EditableFieldRow,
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
  PasswordInput,
  PasswordRequirements,
  PendingDeletion,
  PermissionsMatrix,
  ProfileCard,
  ProfileCompleteness,
  ReauthDialog,
  ResetPasswordForm,
  RoleSelect,
  SessionList,
  SettingsCard,
  SettingsLayout,
  SettingsNav,
  SettingsSection,
  SignInForm,
  SignUpForm,
  SocialLoginButtons,
  SsoDomainPrompt,
  TwoFactorManage,
  TwoFactorSetup,
  UnsavedChangesBar,
  UserMenu,
  VerificationBadge,
  EMAIL_EXISTS,
  maskEmail,
  maskPhoneTail,
  type CheckboxMatrixValue,
  type ConnectedAccount,
  type Passkey,
  type NotificationGroup,
  type RoleOption,
} from "@kairos-ds/ui";
import { VerificationLevelExamples } from "./geo-trust";
import { photo } from "./media";

const icon = { strokeWidth: 1.75 } as const;
const wait = (ms = 900) => new Promise<void>((r) => setTimeout(r, ms));
// Demo dates sit on a 10-minute grid so the server render and hydration agree.
const NOW = Math.floor(Date.now() / 600_000) * 600_000;
const minutesAgo = (m: number) => new Date(NOW - m * 60_000);
const daysAgo = (d: number) => new Date(NOW - d * 86_400_000);
// Old dates that are printed as absolute dates: anchored to a fixed noon (UTC) so the
// prerendered HTML and the browser print the same day, whatever the time zone or build date.
const longAgo = (d: number) => new Date(Date.UTC(2026, 11, 1, 12) - d * 86_400_000);

const providers = [
  { id: "google", name: "Google", lastUsed: true },
  { id: "apple", name: "Apple" },
  { id: "github", name: "GitHub" },
  { id: "microsoft", name: "Microsoft" },
];

function Brand() {
  return (
    <AuthCardBrand>
      <Sparkles {...icon} />
      Tidewater
    </AuthCardBrand>
  );
}

const link = (href: string, text: string) => <a href={href} onClick={(e) => e.preventDefault()}>{text}</a>;

/* ── Blocks ─────────────────────────────────────────────────────────── */

/** Full sign-in page: split card with media, social, password, passkey and SSO. */
export function SignInBlock() {
  const [view, setView] = React.useState<"sign-in" | "sso" | "sent">("sign-in");
  return (
    <div className="flex w-full justify-center rounded-3xl bg-background p-3 sm:p-8">
      <AuthCard
        media={
          <figure className="relative h-full min-h-[34rem]">
            <img src={photo("auth-split", 900, 1200)} alt="" className="absolute inset-0 size-full object-cover" />
            <figcaption className="absolute inset-x-0 bottom-0 grid gap-2 bg-ink/80 p-6">
              <p className="font-display text-heading-4 text-balance">“We moved 40 cabins to Tidewater in a weekend. Guests haven't called once.”</p>
              <p className="text-body-sm opacity-80">Marta Vidal, host in Asturias</p>
            </figcaption>
          </figure>
        }
      >
        <Brand />
        {view === "sign-in" ? (
          <>
            <AuthCardHeader>
              <AuthCardTitle as="h2">Welcome back</AuthCardTitle>
              <AuthCardDescription>Sign in to manage your stays and messages.</AuthCardDescription>
            </AuthCardHeader>
            <AuthCardBody>
              <SignInForm
                social={<SocialLoginButtons providers={providers.slice(0, 3)} onSelect={() => wait(1500)} />}
                forgotPassword={link("#forgot", "Forgot password?")}
                onSubmit={async ({ password }) => {
                  await wait();
                  return password === "tide" ? undefined : "That email and password don't match. Try again or reset your password.";
                }}
                alternatives={
                  <>
                    <PasskeyButton onPasskey={() => wait(1200)} />
                    <Button variant="ghost" onClick={() => setView("sso")}>
                      <KeyRound {...icon} /> Sign in with SSO
                    </Button>
                  </>
                }
              />
            </AuthCardBody>
            <AuthCardFooter>No account? {link("#sign-up", "Create one")}</AuthCardFooter>
          </>
        ) : view === "sso" ? (
          <>
            <AuthCardHeader>
              <AuthCardTitle as="h2">Sign in with SSO</AuthCardTitle>
              <AuthCardDescription>Use your work email and we'll find your company.</AuthCardDescription>
            </AuthCardHeader>
            <SsoDomainPrompt
              redirect={false}
              onSubmit={async (email) => {
                await wait();
                return email.endsWith("@acme.com") ? { provider: "Okta" } : `No SSO is set up for ${email.split("@")[1]}. Try acme.com.`;
              }}
              back={<Button variant="link" onClick={() => setView("sign-in")}>Back to other options</Button>}
            />
          </>
        ) : null}
        <AuthCardLegal>
          By continuing you agree to the {link("#terms", "terms")} and {link("#privacy", "privacy policy")}.
        </AuthCardLegal>
      </AuthCard>
    </div>
  );
}

const settingsGroups = [
  {
    label: "Account",
    items: [
      { id: "personal", label: "Personal info", icon: <User {...icon} /> },
      { id: "security", label: "Login and security", icon: <Lock {...icon} />, keywords: "password 2fa passkey sessions" },
      { id: "notifications", label: "Notifications", icon: <Bell {...icon} /> },
      { id: "payments", label: "Payments", icon: <CreditCard {...icon} />, badge: "1" },
    ],
  },
  {
    label: "Workspace",
    items: [
      { id: "members", label: "Members", icon: <Users {...icon} /> },
      { id: "privacy", label: "Privacy and data", icon: <ShieldCheck {...icon} /> },
      { id: "danger", label: "Danger zone", icon: <TriangleAlert {...icon} />, tone: "destructive" as const },
    ],
  },
];

/** Full account settings page: nav, personal info rows, security, notifications, danger zone. */
export function AccountSettingsBlock() {
  const [page, setPage] = React.useState("personal");
  const [mobileContent, setMobileContent] = React.useState(false);
  return (
    <div className="w-full rounded-3xl bg-background p-4 sm:p-8">
      <SettingsLayout
        headingAs="h2"
        title="Account settings"
        showContent={mobileContent}
        onBack={() => setMobileContent(false)}
        nav={
          <SettingsNav
            groups={settingsGroups}
            value={page}
            onValueChange={(id) => {
              setPage(id);
              setMobileContent(true);
            }}
          />
        }
      >
        {page === "personal" ? <PersonalInfo /> : null}
        {page === "security" ? <SecurityPage /> : null}
        {page === "notifications" ? <NotificationPreferencesDemo /> : null}
        {page === "payments" ? <SettingsSection title="Payments" description="Cards and payouts."><SettingsCard><p className="text-body-sm text-muted-foreground">Your card ending 4242 expires next month.</p></SettingsCard></SettingsSection> : null}
        {page === "members" ? <MembersPage /> : null}
        {page === "privacy" ? <SettingsSection title="Your data" description="Download a copy at any time."><DataExportRequestDemo /></SettingsSection> : null}
        {page === "danger" ? <DangerZoneDemo /> : null}
      </SettingsLayout>
    </div>
  );
}

function PersonalInfo() {
  const [name, setName] = React.useState("Ines Rocha");
  const [draft, setDraft] = React.useState(name);
  const [phone, setPhone] = React.useState("+34 600 123 812");
  const [phoneDraft, setPhoneDraft] = React.useState(phone);
  const [bio, setBio] = React.useState("Surfer, slow traveller, early riser.");
  const [bioDraft, setBioDraft] = React.useState(bio);
  return (
    <>
      <SettingsSection title="Personal info" description="Only you and the hosts you book with see these.">
        <EditableFieldGroup className="rounded-2xl border border-border bg-card px-4 sm:px-5">
          <EditableFieldRow
            label="Legal name"
            value={name}
            description="The name on your ID. Hosts see your first name only."
            dirty={draft !== name}
            onCancel={() => setDraft(name)}
            onSave={async () => {
              await wait(600);
              if (!draft.trim()) return "Enter your legal name.";
              setName(draft.trim());
            }}
          >
            <Field>
              <FieldLabel>Full name</FieldLabel>
              <Input autoComplete="name" value={draft} onChange={(e) => setDraft(e.target.value)} />
            </Field>
          </EditableFieldRow>
          <EditableFieldRow
            label="Phone number"
            value={maskPhoneTail(phone)}
            description="For booking updates and two-step verification."
            dirty={phoneDraft !== phone}
            onCancel={() => setPhoneDraft(phone)}
            onSave={async () => {
              await wait(600);
              setPhone(phoneDraft);
            }}
          >
            <Field>
              <FieldLabel>Phone</FieldLabel>
              <Input type="tel" autoComplete="tel" value={phoneDraft} onChange={(e) => setPhoneDraft(e.target.value)} />
            </Field>
          </EditableFieldRow>
          <EditableFieldRow label="Email" value={maskEmail("ines.rocha@example.com")} locked="Change it from Login and security." />
          <EditableFieldRow label="Government ID" value={null} emptyText="Not provided" description="Needed before your first payout.">
            <IdentityVerificationFlow provider="Veriff" selfie={false} onSubmit={() => wait()} />
          </EditableFieldRow>
        </EditableFieldGroup>
      </SettingsSection>
      <SettingsSection title="About you" description="Shown on your public profile.">
        <SettingsCard dirty={bioDraft !== bio} onSave={async () => { await wait(700); setBio(bioDraft); }} onDiscard={() => setBioDraft(bio)} hint="Up to 280 characters.">
          <Field>
            <FieldLabel>Bio</FieldLabel>
            <Input value={bioDraft} maxLength={280} onChange={(e) => setBioDraft(e.target.value)} />
          </Field>
        </SettingsCard>
      </SettingsSection>
    </>
  );
}

function SecurityPage() {
  return (
    <>
      <SettingsSection title="Two-step verification" description="A code from your phone each time you sign in somewhere new.">
        <TwoFactorManageDemo />
      </SettingsSection>
      <SettingsSection title="Passkeys"><PasskeyManagerDemo /></SettingsSection>
      <SettingsSection title="Where you're signed in"><SessionListDemo /></SettingsSection>
      <SettingsSection title="Connected accounts"><ConnectedAccountsDemo /></SettingsSection>
    </>
  );
}

function MembersPage() {
  return (
    <>
      <SettingsSection title="Invite people" layout="stacked"><InviteMembersDemo /></SettingsSection>
      <SettingsSection title="Members" layout="stacked"><MembersListDemo /></SettingsSection>
    </>
  );
}

/* ── Component demos ────────────────────────────────────────────────── */

function AuthCardDemo() {
  return <SignInBlock />;
}

function SignInFormDemo() {
  return (
    <div className="w-full max-w-sm">
      <SignInForm
        forgotPassword={link("#forgot", "Forgot password?")}
        onSubmit={async ({ password }) => {
          await wait();
          return password === "tide" ? undefined : "That email and password don't match. Try again or reset your password.";
        }}
      />
      <p className="mt-3 text-caption text-muted-foreground">Any email, password “tide” succeeds.</p>
    </div>
  );
}

function SignUpFormDemo() {
  return (
    <div className="w-full max-w-sm">
      <SignUpForm
        social={<SocialLoginButtons layout="row" providers={providers} onSelect={() => wait()} />}
        terms={<>I agree to the {link("#terms", "terms of service")} and {link("#privacy", "privacy policy")}.</>}
        marketing="Send me travel ideas and offers. Unsubscribe any time."
        signIn={link("#sign-in", "Sign in")}
        forgotPassword={link("#forgot", "Reset password")}
        onSubmit={async ({ email }) => {
          await wait();
          return email.startsWith("ines") ? EMAIL_EXISTS : undefined;
        }}
      />
      <p className="mt-3 text-caption text-muted-foreground">Try an email starting with “ines” to see the existing-account path.</p>
    </div>
  );
}

function SocialLoginButtonsDemo() {
  return (
    <div className="grid w-full max-w-md gap-8">
      <SocialLoginButtons providers={providers} onSelect={() => wait(1600)} />
      <SocialLoginButtons layout="row" providers={[...providers, { id: "linkedin", name: "LinkedIn" }, { id: "x", name: "X" }]} onSelect={() => wait(1600)} />
      <SocialLoginButtons
        layout="grid"
        size="md"
        providers={[
          { id: "okta", name: "Okta", icon: <KeyRound {...icon} /> },
          { id: "magic", name: "email link", icon: <Globe {...icon} /> },
        ]}
        onSelect={() => wait()}
      />
    </div>
  );
}

function SsoDomainPromptDemo() {
  return (
    <div className="w-full max-w-sm">
      <SsoDomainPrompt
        redirect={false}
        onSubmit={async (email) => {
          await wait();
          return email.endsWith("@acme.com") ? { provider: "Okta", redirectUrl: "#okta" } : `No SSO is set up for ${email.split("@")[1]}. Try ines@acme.com.`;
        }}
      />
    </div>
  );
}

function MagicLinkSentDemo() {
  return (
    <div className="w-full max-w-md">
      <MagicLinkSent email="ines.rocha@example.com" expiresIn="15 minutes" cooldown={10} onResend={() => wait(600)} onChangeEmail={() => {}} />
    </div>
  );
}

function OtpVerificationDemo() {
  return (
    <div className="w-full max-w-sm">
      <OtpVerification
        destination={maskPhoneTail("+34 600 123 812")}
        cooldown={15}
        attemptsLeft={2}
        onVerify={async (code) => {
          await wait(700);
          return code === "123456" ? undefined : "That code didn't work.";
        }}
        onResend={() => wait(400)}
        onUseAnotherMethod={() => {}}
      />
      <p className="mt-3 text-center text-caption text-muted-foreground">The right code is 123456.</p>
    </div>
  );
}

function ForgotPasswordFormDemo() {
  return (
    <div className="w-full max-w-sm">
      <ForgotPasswordForm onSubmit={() => wait()} back={link("#sign-in", "Back to sign in")} />
    </div>
  );
}

function ResetPasswordFormDemo() {
  const [expired, setExpired] = React.useState(false);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setExpired((v) => !v)}>
        {expired ? "Show the form" : "Show the expired link"}
      </Button>
      <ResetPasswordForm email="ines@example.com" expired={expired} onRequestNewLink={() => setExpired(false)} onSubmit={() => wait()} done={<Button>Sign in</Button>} />
    </div>
  );
}

function PasswordRequirementsDemo() {
  const [value, setValue] = React.useState("");
  return (
    <div className="grid w-full max-w-sm gap-3">
      <Field>
        <FieldLabel>New password</FieldLabel>
        <PasswordInput autoComplete="new-password" value={value} onChange={(e) => setValue(e.target.value)} />
      </Field>
      <PasswordRequirements password={value} breached={value.toLowerCase().includes("password") ? true : value.length >= 12 ? false : undefined} />
    </div>
  );
}

function PasskeyButtonDemo() {
  return (
    <div className="grid w-full max-w-sm gap-4">
      <PasskeyButton onPasskey={() => wait(1200)} />
      <PasskeyButton mode="register" variant="secondary" size="md" icon={<KeyRound {...icon} />} onPasskey={() => wait(1200)} />
    </div>
  );
}

function ReauthDialogDemo() {
  return (
    <ReauthDialog
      action="change your payout account"
      methods={["password", "otp", "passkey"]}
      email="ines@example.com"
      trigger={<Button variant="outline"><Lock {...icon} /> Change payout account</Button>}
      onConfirm={async ({ method, value }) => {
        await wait();
        if (method === "passkey") return;
        return value === "tide" || value === "123456" ? undefined : method === "password" ? "Wrong password." : "That code didn't work.";
      }}
    />
  );
}

const fakeQr = (
  <svg viewBox="0 0 21 21" shapeRendering="crispEdges" aria-label="QR code for Tidewater">
    {Array.from({ length: 21 * 21 }, (_, i) => {
      const x = i % 21;
      const y = Math.floor(i / 21);
      const finder = (cx: number, cy: number) => x >= cx && x < cx + 7 && y >= cy && y < cy + 7 && (x === cx || x === cx + 6 || y === cy || y === cy + 6 || (x >= cx + 2 && x <= cx + 4 && y >= cy + 2 && y <= cy + 4));
      const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      const on = inFinder ? finder(0, 0) || finder(14, 0) || finder(0, 14) : ((x * 7 + y * 13 + x * y) % 5) < 2;
      return on ? <rect key={i} x={x} y={y} width={1} height={1} fill="currentColor" /> : null;
    })}
  </svg>
);

function TwoFactorSetupDemo() {
  const [key, setKey] = React.useState(0);
  return (
    <div className="grid w-full max-w-xl gap-3">
      <TwoFactorSetup
        key={key}
        methods={[
          { id: "app", label: "Authenticator app", description: "Codes from 1Password, Google Authenticator or Authy.", icon: <ShieldCheck {...icon} />, recommended: true },
          { id: "passkey", label: "Passkey", description: "Your fingerprint, face or screen lock.", icon: <KeyRound {...icon} /> },
        ]}
        secret="JBSWY3DPEHPK3PXPJBSWY3DP"
        qr={fakeQr}
        accountLabel="Tidewater (ines@example.com)"
        recoveryTitle="Tidewater recovery codes for ines@example.com"
        recoveryCodes={["7KQ2-9XHD", "M4TR-2PLW", "C8VN-5QJZ", "H3FA-8RKE", "W6YB-1MSD", "P9GU-4NTC", "E2LX-7HVQ", "Z5JM-3BWA"]}
        onVerify={async (code) => {
          await wait(600);
          return code === "123456" ? undefined : "That code didn't work. Codes change every 30 seconds.";
        }}
      />
      <p className="text-caption text-muted-foreground">Code 123456 works. <button className="underline" onClick={() => setKey((k) => k + 1)}>Restart</button></p>
    </div>
  );
}

function TwoFactorManageDemo() {
  return (
    <TwoFactorManage
      methods={[
        { id: "1", label: "Authenticator app", kind: "app", addedAt: longAgo(400), lastUsedAt: daysAgo(2), primary: true },
        { id: "2", label: "Text message to •• ••• 812", kind: "sms", addedAt: longAgo(380) },
      ]}
      recoveryCodesLeft={2}
      onAddMethod={() => {}}
      onMakePrimary={() => {}}
      onRemoveMethod={() => {}}
      onRegenerateCodes={() => {}}
      onDisable={() => {}}
    />
  );
}

function SessionListDemo() {
  const [sessions, setSessions] = React.useState([
    { id: "1", device: "MacBook Air", kind: "laptop" as const, browser: "Safari 19", os: "macOS", location: "Valencia, Spain", ip: "84.120.33.10", lastActiveAt: new Date(NOW), current: true },
    { id: "2", device: "iPhone 16", kind: "mobile" as const, browser: "Tidewater 4.2", os: "iOS", location: "Valencia, Spain", ip: "84.120.33.18", lastActiveAt: minutesAgo(48) },
    { id: "3", device: "Windows PC", kind: "desktop" as const, browser: "Edge 142", os: "Windows 11", location: "Lyon, France", ip: "92.154.7.201", lastActiveAt: daysAgo(6) },
  ]);
  return (
    <div className="w-full max-w-2xl">
      <SessionList
        sessions={sessions}
        onRevoke={async (id) => {
          await wait(500);
          setSessions((s) => s.filter((x) => x.id !== id));
        }}
        onRevokeOthers={async () => {
          await wait(500);
          setSessions((s) => s.filter((x) => x.current));
        }}
      />
    </div>
  );
}

function PasskeyManagerDemo() {
  const [keys, setKeys] = React.useState<Passkey[]>([
    { id: "1", name: "iCloud Keychain", syncedVia: "Synced with iCloud", createdAt: longAgo(210), lastUsedAt: minutesAgo(90) },
    { id: "2", name: "YubiKey 5C", kind: "security-key" as const, createdAt: longAgo(500), lastUsedAt: null },
  ]);
  return (
    <div className="w-full max-w-2xl">
      <PasskeyManager
        passkeys={keys}
        canRemoveLast={false}
        onAdd={async () => {
          await wait(1000);
          setKeys((k) => [...k, { id: String(Date.now()), name: "Chrome on Windows", createdAt: new Date(), lastUsedAt: null }]);
        }}
        onRename={(id, name) => setKeys((k) => k.map((x) => (x.id === id ? { ...x, name } : x)))}
        onRemove={(id) => setKeys((k) => k.filter((x) => x.id !== id))}
      />
    </div>
  );
}

function ConnectedAccountsDemo() {
  const [accounts, setAccounts] = React.useState<ConnectedAccount[]>([
    { id: "google", name: "Google", connected: true, account: "ines.rocha@gmail.com", connectedAt: longAgo(700) },
    { id: "apple", name: "Apple", connected: false, description: "Sign in with Face ID or Touch ID" },
    { id: "github", name: "GitHub", connected: false, description: "Show your projects on your profile", signIn: false },
  ]);
  const toggle = (id: string, connected: boolean) => wait(600).then(() => setAccounts((a) => a.map((x) => (x.id === id ? { ...x, connected, account: connected ? "ines@icloud.com" : undefined, connectedAt: connected ? new Date() : undefined } : x))));
  return (
    <div className="w-full max-w-2xl">
      <ConnectedAccounts accounts={accounts} onConnect={(id) => toggle(id, true)} onDisconnect={(id) => toggle(id, false)} />
    </div>
  );
}

function DangerZoneDemo() {
  const [scheduled, setScheduled] = React.useState<Date | null>(null);
  return (
    <div className="grid w-full max-w-2xl gap-4">
      {scheduled ? <PendingDeletion date={scheduled} onCancel={async () => { await wait(500); setScheduled(null); }} /> : null}
      <DangerZone>
        <DangerZoneItem
          title="Deactivate account"
          description="Hide your profile and listings. Come back any time by signing in."
          action={<DangerConfirm variant="outline" label="Deactivate" title="Deactivate your account?" consequences={["Your profile and listings are hidden.", "Upcoming bookings stay active."]} onConfirm={() => wait()} />}
        />
        <DangerZoneItem
          title="Delete account"
          description="Everything is removed 30 days after you confirm."
          action={
            <DangerConfirm
              label="Delete account"
              title="Delete your account?"
              description="You have 30 days to change your mind."
              before={<p className="text-body-sm">Want a copy first? <a className="underline" href="#export">Download your data</a>.</p>}
              consequences={["Your 3 upcoming bookings are cancelled and refunded.", "Reviews you wrote stay, signed “Former guest”.", "Your €42.10 credit is lost."]}
              confirmText="ines@example.com"
              onConfirm={async () => {
                await wait();
                setScheduled(new Date(Date.now() + 30 * 86_400_000));
              }}
            />
          }
        />
      </DangerZone>
    </div>
  );
}

function DataExportRequestDemo() {
  const [current, setCurrent] = React.useState<null | { id: string; status: "preparing" | "ready"; requestedAt: Date; size?: number; expiresAt?: Date; href?: string }>(null);
  return (
    <div className="w-full max-w-2xl">
      <DataExportRequest
        current={current}
        contents="Profile, bookings, messages, reviews and payments"
        history={[{ id: "h1", requestedAt: longAgo(120), status: "expired", size: 48_200_000 }]}
        onRequest={async () => {
          await wait(500);
          setCurrent({ id: "x", status: "preparing", requestedAt: new Date() });
          setTimeout(() => setCurrent({ id: "x", status: "ready", requestedAt: new Date(), size: 51_400_000, expiresAt: new Date(Date.now() + 7 * 86_400_000), href: "#download" }), 4000);
        }}
      />
    </div>
  );
}

function SettingsSectionDemo() {
  const [saved, setSaved] = React.useState({ name: "Tidewater Cabins", url: "tidewater" });
  const [draft, setDraft] = React.useState(saved);
  const [saving, setSaving] = React.useState(false);
  const dirty = draft.name !== saved.name || draft.url !== saved.url;
  const save = async () => {
    setSaving(true);
    await wait();
    setSaved(draft);
    setSaving(false);
  };
  return (
    <div className="grid w-full gap-10">
      <SettingsSection title="Workspace" description="The name and address your guests see.">
        <SettingsCard dirty={dirty} saving={saving} onSave={save} onDiscard={() => setDraft(saved)} hint="Changes apply to every listing.">
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </Field>
          <Field>
            <FieldLabel>Address</FieldLabel>
            <Input value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
          </Field>
        </SettingsCard>
      </SettingsSection>
      <UnsavedChangesBar open={dirty} saving={saving} onSave={save} onDiscard={() => setDraft(saved)} />
    </div>
  );
}

function SettingsNavDemo() {
  return <AccountSettingsBlock />;
}

function EditableFieldRowDemo() {
  return (
    <div className="w-full max-w-2xl">
      <PersonalInfo />
    </div>
  );
}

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
  {
    id: "marketing",
    label: "Offers and inspiration",
    topics: [
      { id: "deals", label: "Deals on saved places", marketing: true },
      { id: "news", label: "Newsletter", marketing: true, channels: ["email"] },
    ],
  },
];

function NotificationPreferencesDemo() {
  const [value, setValue] = React.useState<CheckboxMatrixValue>({ messages: ["email", "push", "sms"], reminders: ["push"], deals: ["email"], news: ["email"], receipts: ["push"] });
  return (
    <div className="w-full max-w-3xl">
      <NotificationPreferences groups={notificationGroups} value={value} onValueChange={setValue} />
    </div>
  );
}

function ProfileCardDemo() {
  const badges = (
    <>
      <VerificationBadge kind="identity" details="Government ID and a selfie, matched by Veriff." verifiedAt={longAgo(300)} />
      <VerificationBadge kind="email" size="md" />
      <VerificationBadge kind="phone" />
    </>
  );
  return (
    <div className="grid w-full max-w-2xl gap-10">
      <ProfileCard
        name="Marta Vidal"
        avatarSrc={photo("marta", 200, 200)}
        title="Superhost · Hosting for 6 years"
        stats={[{ label: "Reviews", value: 214 }, { label: "Rating", value: "4.94" }, { label: "Years hosting", value: 6 }]}
        badges={badges}
        location="Llanes, Spain"
        languages={["Spanish", "English", "French"]}
        joined="Joined in 2019"
        about="I restore old fishermen's cabins along the coast and love telling guests where the tide pools are."
        actions={<Button variant="secondary">Message Marta</Button>}
        onReport={() => {}}
      />
      <ProfileCard variant="header" name="Ines Rocha" title="Guest since 2021" badges={<VerificationBadge kind="identity" status="pending" />} stats={[{ label: "Trips", value: 18 }, { label: "Reviews", value: 11 }]} />
    </div>
  );
}

function ProfileCompletenessDemo() {
  const [items, setItems] = React.useState([
    { id: "email", label: "Confirm your email", done: true },
    { id: "photo", label: "Add a profile photo", done: false, actionLabel: "Add photo" },
    { id: "phone", label: "Verify your phone", done: false, actionLabel: "Verify" },
    { id: "bio", label: "Write a short bio", done: true },
    { id: "id", label: "Verify your identity", done: false, actionLabel: "Start", weight: 2 },
  ]);
  return (
    <div className="w-full max-w-md">
      <ProfileCompleteness
        description="Hosts accept complete profiles faster."
        items={items.map((i) => ({ ...i, onClick: () => setItems((all) => all.map((x) => (x.id === i.id ? { ...x, done: true } : x))) }))}
        onDismiss={() => setItems((all) => all.map((x) => ({ ...x, done: false })))}
      />
    </div>
  );
}

function VerificationBadgeDemo() {
  return (
    <div className="flex flex-wrap gap-2">
      <VerificationBadge kind="identity" details="Government ID and a selfie, matched by Veriff." verifiedAt={longAgo(300)} />
      <VerificationBadge kind="email" />
      <VerificationBadge kind="phone" status="pending" />
      <VerificationBadge kind="business" details="Company registration B-12345678 checked against the Spanish registry." />
      <VerificationBadge kind="custom" label="Superhost" icon={<Sparkles {...icon} />} size="sm" />
      <VerificationBadge kind="identity" status="unverified" />
      <div className="mt-6 basis-full">
        <VerificationLevelExamples />
      </div>
    </div>
  );
}

function IdentityVerificationFlowDemo() {
  const [status, setStatus] = React.useState<"pending" | "verified" | "rejected" | null>(null);
  return (
    <div className="grid w-full max-w-lg gap-3">
      <IdentityVerificationFlow
        provider="Veriff"
        status={status}
        rejectionReason="The photo of the back was too blurry to read."
        onRetry={() => setStatus(null)}
        checkImage={(blob) => (blob.size < 60_000 ? ["The photo looks small; text may be hard to read."] : [])}
        onSubmit={async () => {
          await wait();
          setStatus("pending");
          setTimeout(() => setStatus("rejected"), 3000);
        }}
      />
    </div>
  );
}

function UserMenuDemo() {
  return (
    <div className="flex w-full flex-wrap items-start justify-between gap-6">
      <UserMenu
        user={{ name: "Ines Rocha", email: "ines@example.com" }}
        language={{ value: "en", options: [{ value: "en", label: "English" }, { value: "es", label: "Español" }], onValueChange: () => {} }}
        onSignOut={() => {}}
        align="start"
      >
        <DropdownMenuItem><User {...icon} /> Profile</DropdownMenuItem>
        <DropdownMenuItem><Settings {...icon} /> Account settings</DropdownMenuItem>
        <DropdownMenuItem><CreditCard {...icon} /> Payments</DropdownMenuItem>
      </UserMenu>
      <div className="w-64 rounded-2xl border border-border bg-card p-2">
        <UserMenu trigger="full" side="top" align="start" user={{ name: "Ines Rocha", email: "ines@example.com", avatarSrc: photo("ines", 120, 120) }} onSignOut={() => {}}>
          <DropdownMenuItem><LogOut {...icon} /> Sign out everywhere</DropdownMenuItem>
        </UserMenu>
      </div>
    </div>
  );
}

function AccountSwitcherDemo() {
  const [value, setValue] = React.useState("guest");
  return (
    <AccountSwitcher
      value={value}
      onValueChange={setValue}
      accounts={[
        { id: "guest", name: "Ines Rocha", email: "ines@example.com", tag: "Guest" },
        { id: "host", name: "Ines Rocha", email: "ines@cabins.es", tag: "Host", avatarSrc: photo("ines", 120, 120) },
        { id: "work", name: "Ines Rocha", email: "ines@acme.com", signedOut: true },
      ]}
      onAddAccount={() => {}}
      onSignOutAll={() => {}}
      className="w-72 max-w-full"
    />
  );
}

function OrgSwitcherDemo() {
  const [value, setValue] = React.useState("tide");
  return (
    <OrgSwitcher
      hotkeys
      value={value}
      onValueChange={setValue}
      onCreate={() => {}}
      noun="workspace"
      organizations={[
        { id: "tide", name: "Tidewater Cabins", role: "Owner", plan: "Pro" },
        { id: "acme", name: "Acme Travel", role: "Admin", logo: <img src={photo("acme", 64, 64)} alt="" /> },
        { id: "north", name: "North Coast Stays", role: "Member" },
      ]}
      className="w-64"
    />
  );
}

function AccountHomeDemo() {
  return (
    <div className="w-full">
      <AccountHome
        headingAs="h2"
        name="Account"
        subtitle={<>Ines Rocha, ines@example.com · <a href="#profile">Go to profile</a></>}
        attention={
          <Alert variant="warning">
            <AlertTitle>Confirm your phone number</AlertTitle>
            <AlertDescription>Hosts need a way to reach you before your Lisbon trip.</AlertDescription>
          </Alert>
        }
      >
        <AccountHomeSection title="Coming up">
          <div className="grid gap-3 sm:grid-cols-2">
            <AccountHomeCard label="Next trip" value="Lisbon · 12–16 Feb" detail="Alfama loft, 4 nights" media={<img src={photo("lisbon", 200, 200)} alt="" />} action={<Button size="sm" variant="secondary">View trip</Button>} />
            <AccountHomeCard label="Travel credit" value="€42.10" detail="Expires 30 June" />
          </div>
        </AccountHomeSection>
        <AccountHomeGrid>
          <AccountHomeTile href="#personal" icon={<User {...icon} />} title="Personal info" description="Name, phone and how we reach you" />
          <AccountHomeTile href="#security" icon={<ShieldCheck {...icon} />} title="Login and security" description="Password, passkeys, devices" badge="1" />
          <AccountHomeTile href="#payments" icon={<CreditCard {...icon} />} title="Payments and payouts" description="Cards, coupons, credits" />
          <AccountHomeTile href="#notifications" icon={<Bell {...icon} />} title="Notifications" description="Email, push and SMS" />
          <AccountHomeTile href="#privacy" icon={<Lock {...icon} />} title="Privacy and sharing" description="Download or delete your data" />
          <AccountHomeTile href="#members" icon={<Users {...icon} />} title="Co-hosts" description="Invite people to help" />
        </AccountHomeGrid>
      </AccountHome>
    </div>
  );
}

const roles: RoleOption[] = [
  { value: "admin", label: "Admin", description: "Everything except billing and deleting the workspace" },
  { value: "editor", label: "Editor", description: "Edit listings, prices and calendars" },
  { value: "viewer", label: "Viewer", description: "See bookings and reports" },
  { value: "cleaner", label: "Cleaning crew", description: "Check-out times and notes only", custom: true },
  { value: "owner", label: "Owner", disabled: "You can't grant a role above your own" },
];

function MembersListDemo() {
  const [members, setMembers] = React.useState([
    { id: "1", name: "Ines Rocha", email: "ines@tidewater.es", role: "admin", owner: true, you: true, twoFactor: true, lastActiveAt: new Date(NOW) },
    { id: "2", name: "Theo Laurent", email: "theo@tidewater.es", role: "editor", twoFactor: true, sso: true, lastActiveAt: minutesAgo(180), avatarSrc: photo("theo", 120, 120) },
    { id: "3", name: "Ana Prieto", email: "ana@tidewater.es", role: "viewer", twoFactor: false, lastActiveAt: daysAgo(12) },
    { id: "4", email: "lucas@gmail.com", role: "cleaner", status: "invited" as const, invitedAt: daysAgo(2) },
    { id: "5", email: "noor@tidewater.es", role: "viewer", status: "expired" as const, invitedAt: daysAgo(20) },
  ]);
  return (
    <div className="w-full max-w-3xl">
      <MembersList
        members={members}
        roles={roles}
        onRoleChange={(id, role) => setMembers((m) => m.map((x) => (x.id === id ? { ...x, role } : x)))}
        onRemove={(id) => setMembers((m) => m.filter((x) => x.id !== id))}
        onResendInvite={() => wait(400)}
        onRevokeInvite={(id) => setMembers((m) => m.filter((x) => x.id !== id))}
        onTransferOwnership={() => {}}
      />
    </div>
  );
}

function InviteMembersDemo() {
  return (
    <div className="w-full max-w-2xl">
      <InviteMembers roles={roles} defaultRole="editor" seatsLeft={3} allowedDomains={["tidewater.es"]} existing={["ines@tidewater.es"]} onInvite={() => wait()} />
    </div>
  );
}

function RoleSelectDemo() {
  return (
    <div className="grid w-full max-w-xs gap-4">
      <Field>
        <FieldLabel>Role</FieldLabel>
        <RoleSelect roles={roles} defaultValue="editor" />
      </Field>
      <RoleSelect size="sm" aria-label="Role for Theo" roles={roles} defaultValue="viewer" />
    </div>
  );
}

function PermissionsMatrixDemo() {
  return (
    <div className="w-full">
      <PermissionsMatrix
        roles={[
          { id: "owner", label: "Owner", locked: true },
          { id: "admin", label: "Admin", inherits: "editor" },
          { id: "editor", label: "Editor", inherits: "viewer" },
          { id: "viewer", label: "Viewer" },
        ]}
        groups={[
          { id: "listings", label: "Listings", permissions: [{ id: "listings.view", label: "View" }, { id: "listings.edit", label: "Edit" }, { id: "listings.delete", label: "Delete" }] },
          { id: "bookings", label: "Bookings", permissions: [{ id: "bookings.view", label: "View" }, { id: "bookings.refund", label: "Refund", description: "Up to the full amount" }, { id: "bookings.export", label: "Export" }] },
          { id: "billing", label: "Billing", permissions: [{ id: "billing.view", label: "View invoices" }, { id: "billing.manage", label: "Change plan" }] },
        ]}
        defaultValue={{ "listings.view": ["viewer"], "bookings.view": ["viewer"], "listings.edit": ["editor"], "bookings.refund": ["admin"], "listings.delete": ["admin"] }}
        onSave={() => wait()}
      />
    </div>
  );
}

function CheckboxMatrixDemo() {
  return (
    <div className="w-full max-w-2xl">
      <CheckboxMatrix
        caption="API key scopes"
        showCaption
        cornerLabel="Resource"
        columnToggles
        columns={[{ id: "read", label: "Read" }, { id: "write", label: "Write" }, { id: "delete", label: "Delete" }]}
        groups={[
          { id: "content", label: "Content", rows: [{ id: "listings", label: "Listings" }, { id: "photos", label: "Photos" }] },
          { id: "money", label: "Money", rows: [{ id: "payouts", label: "Payouts", description: "Write needs a verified account" }, { id: "invoices", label: "Invoices" }] },
        ]}
        defaultValue={{ listings: ["read", "write"], photos: ["read"], invoices: ["read"] }}
        getCell={(row, col) => (row === "payouts" && col !== "read" ? { locked: true, reason: "Verify your identity first" } : row === "invoices" && col === "delete" ? { hidden: true } : undefined)}
      />
    </div>
  );
}

/** Full-page blocks, for the integrator to place on a blocks page. */
export const blocks: Record<string, { Demo: ComponentType; title: string }> = {
  "sign-in-page": { Demo: SignInBlock, title: "Sign-in page" },
  "account-settings-page": { Demo: AccountSettingsBlock, title: "Account settings page" },
};

/** slug → demo for the account area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "auth-card": { Demo: AuthCardDemo },
  "sign-in-form": { Demo: SignInFormDemo },
  "sign-up-form": { Demo: SignUpFormDemo },
  "social-login-buttons": { Demo: SocialLoginButtonsDemo },
  "sso-domain-prompt": { Demo: SsoDomainPromptDemo },
  "magic-link-sent": { Demo: MagicLinkSentDemo },
  "otp-verification": { Demo: OtpVerificationDemo },
  "forgot-password-form": { Demo: ForgotPasswordFormDemo },
  "reset-password-form": { Demo: ResetPasswordFormDemo },
  "password-requirements": { Demo: PasswordRequirementsDemo },
  "passkey-button": { Demo: PasskeyButtonDemo },
  "reauth-dialog": { Demo: ReauthDialogDemo },
  "two-factor-setup": { Demo: TwoFactorSetupDemo },
  "session-list": { Demo: SessionListDemo },
  "passkey-manager": { Demo: PasskeyManagerDemo },
  "connected-accounts": { Demo: ConnectedAccountsDemo },
  "danger-zone": { Demo: DangerZoneDemo },
  "data-export-request": { Demo: DataExportRequestDemo },
  "settings-section": { Demo: SettingsSectionDemo },
  "settings-nav": { Demo: SettingsNavDemo },
  "editable-field-row": { Demo: EditableFieldRowDemo },
  "notification-preferences": { Demo: NotificationPreferencesDemo },
  "profile-card": { Demo: ProfileCardDemo },
  "profile-completeness": { Demo: ProfileCompletenessDemo },
  "verification-badge": { Demo: VerificationBadgeDemo },
  "identity-verification-flow": { Demo: IdentityVerificationFlowDemo },
  "user-menu": { Demo: UserMenuDemo },
  "account-switcher": { Demo: AccountSwitcherDemo },
  "org-switcher": { Demo: OrgSwitcherDemo },
  "account-home": { Demo: AccountHomeDemo },
  "members-list": { Demo: MembersListDemo },
  "invite-members": { Demo: InviteMembersDemo },
  "role-select": { Demo: RoleSelectDemo },
  "permissions-matrix": { Demo: PermissionsMatrixDemo },
  "checkbox-matrix": { Demo: CheckboxMatrixDemo },
};

