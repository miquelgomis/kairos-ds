"use client";

import * as React from "react";
import type { ComponentType } from "react";
import { BadgeCheck, Globe } from "lucide-react";
import {
  Combobox,
  ComplianceFacts,
  CountryFlag,
  CountryLabel,
  DomainVerification,
  Field,
  FieldDescription,
  FieldLabel,
  FlagGroup,
  LocaleProvider,
  useCountryOptions,
  VerificationBadge,
  VerificationCriteria,
} from "@kairos-ds/ui";

const icon = { strokeWidth: 1.75 } as const;
const NOW = new Date(2026, 10, 20).getTime();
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

function CountryFlagDemo() {
  return (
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
