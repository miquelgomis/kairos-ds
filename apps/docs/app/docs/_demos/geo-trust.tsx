"use client";

import * as React from "react";
import type { ComponentType } from "react";
import { BadgeCheck, Globe, Truck } from "lucide-react";
import {
  Badge,
  Button,
  Combobox,
  ComplianceFacts,
  CountryFlag,
  CountryLabel,
  DomainVerification,
  Field,
  FieldDescription,
  FieldLabel,
  FlagGroup,
  FlagIcon,
  FlagProvider,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
  LanguageSwitcher,
  Link,
  LocaleProvider,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tag,
  type FlagDefinitions,
  useCountryOptions,
  VerificationBadge,
  VerificationCriteria,
} from "@kairos-ds/ui";

const icon = { strokeWidth: 1.75 } as const;
// Noon UTC: absolute dates print the same day on the server and in any browser zone.
const NOW = Date.UTC(2026, 10, 20, 12);
const daysAgo = (d: number) => new Date(NOW - d * 86_400_000);
const wait = (ms = 900) => new Promise<void>((r) => setTimeout(r, ms));

const sample = ["BR", "JP", "NG", "CA", "IN", "DE", "MX", "KR", "AU", "ZA", "FR", "AR", "GB", "US", "EU", "CH", "NP", "KE"];

function CountryPickerRecipe() {
  const [country, setCountry] = React.useState<string | null>("JP");
  const [markets, setMarkets] = React.useState<string[]>(["BR", "MX"]);
  const all = useCountryOptions({ priority: ["US", "IN", "BR"] });
  const americas = useCountryOptions({ allow: ["americas"], groupByRegion: true });
  return (
    <div className="grid w-full max-w-md gap-4">
      <Field>
        <FieldLabel>Country</FieldLabel>
        <Combobox name="country" options={all} value={country} onValueChange={setCountry} placeholder="Choose a country" searchPlaceholder="Search by name or code" />
        <FieldDescription>Search in your language, in English or by code: “Japón”, “Japan”, “JP”.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Markets you ship to</FieldLabel>
        <Combobox multiple name="markets" options={americas} value={markets} onValueChange={setMarkets} placeholder="Add markets" searchPlaceholder="Search the Americas" />
      </Field>
    </div>
  );
}

/**
 * Demo-only registry: regional flags drawn for this page, not shipped as
 * defaults. Apps add their own with FlagProvider or registerFlags().
 */
const regionalFlags: FlagDefinitions = {
  "ES-CT": {
    label: { en: "Catalonia", ca: "Catalunya", es: "Cataluña" },
    artwork: { draw: "h #fcdd09 #da121a #fcdd09 #da121a #fcdd09 #da121a #fcdd09 #da121a #fcdd09" },
    region: "europe",
  },
  "ES-PV": {
    label: { en: "Basque Country", eu: "Euskadi", es: "País Vasco" },
    artwork: { draw: "h #d52b1e;l #009b48 2.6 0,0 24,18;l #009b48 2.6 24,0 0,18;x w 12 9 2.2" },
    region: "europe",
  },
  "GB-SCT": { label: { en: "Scotland", gd: "Alba" }, artwork: { draw: "h #0065bd;l w 3.4 0,0 24,18;l w 3.4 24,0 0,18" }, region: "europe" },
  "GB-WLS": {
    label: { en: "Wales", cy: "Cymru" },
    artwork: { draw: "h w #00b140;d #d30731 M5,12.5 L8,9.5 L7,6 L10,7.2 L12,4 L13.2,7.2 L16.4,5.8 L15.4,9 L19.2,8.4 L17.2,11 L20,13.4 L16,12.4 L14.2,14.6 L11.2,12.6 L8,14.6Z" },
    region: "europe",
  },
  "X-HARBOR": {
    label: "Harbor Rowing Club",
    artwork: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="20" fill="#1d3557"/><path d="M0 14h30v6H0z" fill="#f1faee"/><circle cx="15" cy="9" r="4" fill="#e9c46a"/></svg>',
    },
    aspect: 3 / 2,
  },
};

const ratios = ["4:3", "3:2", "2:1", "1:1"] as const;

function FlagsAsIcons() {
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" startIcon={<FlagIcon code="JP" />} endIcon={<Truck strokeWidth={1.75} />}>Ship to Japan</Button>
        <Button size="sm" variant="ghost" startIcon={<FlagIcon code="BR" ratio="1:1" shape="circle" />}>Brazil store</Button>
        <LanguageSwitcher
          display="name"
          defaultValue="ca"
          languages={[
            { code: "en", label: "English", hint: "English" },
            { code: "ca", label: "Català", hint: "Catalan", flag: <FlagIcon code="ES-CT" /> },
            { code: "cy", label: "Cymraeg", hint: "Welsh", flag: <FlagIcon code="GB-WLS" /> },
            { code: "ja", label: "日本語", hint: "Japanese", flag: <FlagIcon code="JP" /> },
            { code: "sw", label: "Kiswahili", hint: "Swahili" },
          ]}
        />
      </div>
      <p className="text-body-sm text-muted-foreground">
        A flag is a place, not a language: English and Swahili have no flag here, and the name always shows.
      </p>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm">
        <Link href="#ca" className="inline-flex items-center gap-1.5"><FlagIcon code="CA" />Canada site</Link>
        <Link href="#in" className="inline-flex items-center gap-1.5"><FlagIcon code="IN" />India site</Link>
        <Link href="#za" className="inline-flex items-center gap-1.5"><FlagIcon code="ZA" />South Africa site</Link>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Tag startIcon={<FlagIcon code="MX" />}>Mexico</Tag>
        <Tag startIcon={<FlagIcon code="KR" />}>South Korea</Tag>
        <Badge variant="outline" startIcon={<FlagIcon code="NG" size="xs" />}>Ships from Nigeria</Badge>
      </div>
      <Tabs defaultValue="fr" className="max-w-full">
        <TabsList aria-label="Region" className="max-w-full overflow-x-auto">
          <TabsTrigger value="fr" startIcon={<FlagIcon code="FR" />}>France</TabsTrigger>
          <TabsTrigger value="au" startIcon={<FlagIcon code="AU" />}>Australia</TabsTrigger>
          <TabsTrigger value="ar" startIcon={<FlagIcon code="AR" />}>Argentina</TabsTrigger>
        </TabsList>
        <TabsContent value="fr" className="text-body-sm text-muted-foreground">Prices in euros, delivery in 2–4 days.</TabsContent>
        <TabsContent value="au" className="text-body-sm text-muted-foreground">Prices in Australian dollars, delivery in 6–9 days.</TabsContent>
        <TabsContent value="ar" className="text-body-sm text-muted-foreground">Prices in Argentine pesos, delivery in 7–10 days.</TabsContent>
      </Tabs>
      <div className="grid w-full max-w-md gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel>Currency region</FieldLabel>
          <Select defaultValue="jp">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="jp" startIcon={<FlagIcon code="JP" />}>Japan · JPY</SelectItem>
              <SelectItem value="gb" startIcon={<FlagIcon code="GB" />}>United Kingdom · GBP</SelectItem>
              <SelectItem value="ch" startIcon={<FlagIcon code="CH" />}>Switzerland · CHF</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>Phone</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <FlagIcon code="KE" />
              <InputGroupText className="border-e border-input pe-2.5 font-mono tabular-nums">+254</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput type="tel" inputMode="tel" autoComplete="tel-national" placeholder="712 345 678" />
          </InputGroup>
        </Field>
      </div>
    </div>
  );
}

function FlagRatios() {
  return (
    <div className="grid gap-3" role="group" aria-label="Ratios">
      {ratios.map((ratio) => (
        <div key={ratio} className="flex flex-wrap items-center gap-3">
          <span className="w-10 font-mono text-caption text-muted-foreground">{ratio}</span>
          {["US", "JP", "GB", "NP", "CH", "ZA"].map((code) => (
            <CountryFlag key={code} code={code} ratio={ratio} size="lg" shape={ratio === "1:1" ? "circle" : ratio === "2:1" ? "pill" : "rounded"} />
          ))}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <span className="w-10 font-mono text-caption text-muted-foreground">fit</span>
        <CountryFlag code="US" ratio="2:1" size="lg" fit="contain" label="United States, whole flag" />
        <CountryFlag code="NP" ratio="3:2" size="lg" />
        <CountryFlag code="KR" ratio="1:1" size="lg" fit="contain" label="South Korea, whole flag" />
      </div>
    </div>
  );
}

function RegionalFlags() {
  return (
    <FlagProvider flags={regionalFlags}>
      <div className="grid gap-3 text-body-sm">
        <div className="flex flex-wrap items-center gap-3">
          {Object.keys(regionalFlags).map((code) => <CountryFlag key={code} code={code} size="xl" />)}
          {Object.keys(regionalFlags).map((code) => <CountryFlag key={`${code}-c`} code={code} ratio="1:1" shape="circle" size="lg" />)}
        </div>
        <LocaleProvider locale="ca-ES"><CountryLabel code="ES-CT" /></LocaleProvider>
        <FlagGroup label="Teams from" codes={["GB-SCT", "GB-WLS", "ES-PV", "ES-CT", "X-HARBOR"]} max={3} />
        <RegionalPicker />
      </div>
    </FlagProvider>
  );
}

function RegionalPicker() {
  const options = useCountryOptions({ allow: ["ES", "GB", "FR"], extra: Object.keys(regionalFlags), groupByRegion: true });
  return (
    <Field className="max-w-md">
      <FieldLabel>Team region</FieldLabel>
      <Combobox options={options} defaultValue="GB-SCT" searchPlaceholder="Search regions and countries" />
    </Field>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3">
      <h3 className="font-display text-heading-4">{title}</h3>
      {children}
    </section>
  );
}

function CountryFlagDemo() {
  return (
    <div className="grid w-full gap-10">
      <FlagProvider flags={regionalFlags}>
        <Section title="As icons">
          <FlagsAsIcons />
        </Section>
      </FlagProvider>
      <Section title="Ratios and shapes">
        <FlagRatios />
      </Section>
      <Section title="Custom and regional flags">
        <RegionalFlags />
      </Section>
      <Section title="Flags, labels and groups">
      <div className="grid w-full gap-8">
      <div className="flex flex-wrap items-center gap-3" aria-label="Flags">
        {sample.map((code) => <CountryFlag key={code} code={code} size="lg" />)}
      </div>
      <div className="flex flex-wrap items-end gap-4">
        {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => <CountryFlag key={size} code="KE" size={size} />)}
        <CountryFlag code="CA" ratio="1:1" size={32} />
        <CountryFlag code="BR" ratio="1:1" size={32} shape="circle" />
        <CountryFlag code="US" ratio="1:1" size={32} shape="circle" />
      </div>
      <div className="grid gap-2 text-body-sm">
        <CountryLabel code="MX" />
        <LocaleProvider locale="ja-JP"><CountryLabel code="DE" showCode /></LocaleProvider>
        <FlagGroup label="Ships from" codes={["IN", "VN", "BR", "PL", "TR"]} max={2} />
        <FlagGroup label={<span className="inline-flex items-center gap-1"><Globe {...icon} className="size-4" aria-hidden />Offices</span>} codes={["SG", "AU", "NZ"]} display="name" />
      </div>
      <CountryPickerRecipe />
      </div>
      </Section>
    </div>
  );
}

function ComplianceFactsDemo() {
  return (
    <div className="grid w-full max-w-xl gap-8">
      <section className="rounded-2xl border border-border bg-card p-5">
        <h3 className="font-display text-heading-4">Cloud notes app</h3>
        <ComplianceFacts
          className="mt-2"
          headquarters="CA"
          headquartersDetail="Toronto"
          dataLocation={{ countries: ["CA", "US", "JP", "AU", "BR"], provider: "Shared cloud provider" }}
          documents={[
            { label: "Privacy policy", value: "#privacy" },
            { label: "Data processing agreement", value: "#dpa" },
            { label: "Sub-processors", value: null },
            { label: "Security overview", value: false },
          ]}
          certifications={[
            { name: "ISO 27001", source: "verified", verifiedAt: daysAgo(40) },
            { name: "SOC 2 Type II", source: "declared" },
          ]}
          facts={[
            { id: "self-hosting", label: "Self-hosting", value: false },
            { id: "license", label: "Licence", value: "Proprietary" },
            { id: "export", label: "Full data export", value: null, hint: "Not stated by the vendor." },
          ]}
        />
      </section>
      <section className="rounded-2xl border border-border bg-card p-5">
        <h3 className="font-display text-heading-4">Handmade ceramics shop</h3>
        <ComplianceFacts
          className="mt-2"
          labels={{ dataLocation: "Ships from" }}
          headquarters="MX"
          dataLocation={{ countries: ["MX"] }}
          documents={[{ label: "Returns policy", value: "#returns" }, { label: "Shipping policy", value: "#shipping" }]}
          certifications={[]}
          facts={[
            { label: "Lead-free glazes", value: true, source: "declared" },
            { label: "Business registered", value: true, source: "verified" },
          ]}
        />
      </section>
    </div>
  );
}

function DomainVerificationDemo() {
  const attempts = React.useRef(0);
  return (
    <div className="w-full max-w-2xl">
      <DomainVerification
        domain="shop.example.com"
        token="kx7-29fa-1c4e"
        productName="our store builder"
        onSendEmail={() => wait()}
        onVerify={async () => {
          await wait(1200);
          attempts.current += 1;
          return attempts.current % 2 === 1 ? { ok: false, reason: "No TXT or meta tag with the token was found on shop.example.com." } : { ok: true };
        }}
      />
    </div>
  );
}

/** Tiered and expiring examples, shown on the verification-badge page. */
export function VerificationLevelExamples() {
  const now = new Date(NOW);
  return (
    <div className="grid w-full gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <VerificationBadge
          size="lg"
          level={2}
          of={3}
          levelName="Business checked"
          details="Registration number matched in the public company registry; address confirmed by letter."
          verifiedAt={daysAgo(60)}
          expiresAt={daysAgo(-300)}
          methodologyHref="#methodology"
          now={now}
        />
        <VerificationBadge level={3} of={3} levelName="Seller verified" icon={<BadgeCheck {...icon} />} verifiedAt={daysAgo(400)} expiresAt={daysAgo(35)} now={now} />
        <VerificationBadge status="pending" level={1} of={3} size="sm" />
        <VerificationBadge
          status="unverified"
          level={0}
          of={3}
          basis="What you see here was entered by the host and has not been checked."
          missing={["Identity", "Property ownership or lease", "Safety equipment"]}
          methodologyHref="#methodology"
        />
      </div>
      <VerificationCriteria
        caption="What each level checks"
        showCaption
        levels={["Basic", "Identity checked", "Business checked"]}
        criteria={[
          { level: 1, criterion: "Email and phone confirmed", status: "met", checkedAt: daysAgo(120) },
          { level: 2, criterion: "Government ID matched to a selfie", status: "met", checkedAt: daysAgo(90), note: "By an identity provider" },
          { level: 3, criterion: "Company registry entry", status: "met", checkedAt: daysAgo(60) },
          { level: 3, criterion: "Registered address", status: "pending" },
          { level: 3, criterion: "Tax number", status: "unchecked" },
        ]}
      />
    </div>
  );
}

export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "country-flag": { Demo: CountryFlagDemo },
  "compliance-facts": { Demo: ComplianceFactsDemo },
  "domain-verification": { Demo: DomainVerificationDemo },
};
