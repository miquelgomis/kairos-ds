/**
 * Email templates built from email-kit: blocks to copy, not components.
 * Every brand, person, address and amount here is fictional. Images are
 * drawn locally (data URIs) for the docs; in a real email use hosted
 * PNG or JPG files with absolute URLs.
 */
import type { ReactElement } from "react";
import {
  EmailAddress,
  EmailButton,
  EmailCallout,
  EmailCode,
  EmailColumn,
  EmailColumns,
  EmailDivider,
  EmailFacts,
  EmailFooter,
  EmailHeading,
  EmailImage,
  EmailItems,
  EmailLayout,
  EmailLink,
  EmailList,
  EmailProgress,
  EmailSection,
  EmailText,
  EmailTotals,
  formatCurrency,
  formatDate,
  formatNumber,
} from "@kairos-ds/ui";
import { photo } from "./media";

const when = (iso: string, locale = "en-GB") =>
  formatDate(new Date(iso), locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" });
const day = (iso: string, locale = "en-GB") => formatDate(new Date(iso), locale, { dateStyle: "long", timeZone: "Europe/Madrid" });

// Fictional brands from different kinds of product.
const notes = { name: "Fernhill", href: "https://fernhill.example" };
const analytics = { name: "Brightloop", href: "https://brightloop.example" };
const finance = { name: "Tallyfold", href: "https://tallyfold.example" };
const shop = { name: "Oak & Thread", href: "https://oakandthread.example" };
const studio = { name: "Studio Mira", href: "https://studiomira.example" };
const stay = { name: "Casa Ribera", href: "https://casaribera.example" };
const kitchen = { name: "The Slow Kitchen", href: "https://slowkitchen.example" };

const legal = (company: string, address: string) => ({ company, address });

function SignInCode() {
  return (
    <EmailLayout
      subject="Your sign-in code: 482913"
      preheader="Your sign-in code is 482913. It expires in 10 minutes."
      brand={notes}
      footer={
        <EmailFooter
          reason="You get this because someone asked to sign in to Fernhill with this address. If it was not you, ignore it: nobody can sign in without the code."
          {...legal("Fernhill Ltd", "12 Rue des Tanneurs, 69002 Lyon, France")}
        />
      }
    >
      <EmailHeading>Your sign-in code</EmailHeading>
      <EmailText>Enter this code on the sign-in page to continue.</EmailText>
      <EmailCode note="Expires in 10 minutes. Use it once.">482913</EmailCode>
      <EmailText tone="muted" size="sm">
        Fernhill staff never ask for this code. Do not share it with anyone.
      </EmailText>
    </EmailLayout>
  );
}

function MagicLink() {
  const href = "https://brightloop.example/auth/link?token=7f3a9c2e";
  return (
    <EmailLayout
      subject="Sign in to Brightloop"
      preheader="Your sign-in link works once and expires in 15 minutes."
      brand={analytics}
      footer={
        <EmailFooter
          reason="You get this because someone asked for a sign-in link for this address. If it was not you, ignore it."
          {...legal("Brightloop GmbH", "Torstraße 140, 10119 Berlin, Germany")}
        />
      }
    >
      <EmailHeading>Sign in to Brightloop</EmailHeading>
      <EmailText>Use the button to sign in on this device. The link works once and expires in 15 minutes.</EmailText>
      <EmailButton href={href} fallback="Button not working? Paste this link into your browser:">
        Sign in
      </EmailButton>
      <EmailFacts
        rows={[
          { label: "Requested from", value: "Safari on macOS" },
          { label: "Near", value: "Berlin, Germany" },
          { label: "At", value: when("2026-12-14T09:42:00Z") },
        ]}
      />
    </EmailLayout>
  );
}

function VerifyEmail() {
  return (
    <EmailLayout
      subject="Confirm your email address"
      preheader="Confirm your address to finish setting up your Fernhill account."
      brand={notes}
      footer={
        <EmailFooter
          reason="You get this because this address was used to create a Fernhill account. If it was not you, ignore this email and no account will be created."
          {...legal("Fernhill Ltd", "12 Rue des Tanneurs, 69002 Lyon, France")}
        />
      }
    >
      <EmailHeading>Welcome to Fernhill, Ana</EmailHeading>
      <EmailText>Confirm that **ana@example.com** is your address and your account is ready.</EmailText>
      <EmailButton href="https://fernhill.example/verify?token=c41d" fallback="Button not working? Paste this link into your browser:">
        Confirm my address
      </EmailButton>
      <EmailHeading level={2}>Three things to try first</EmailHeading>
      <EmailList
        ordered
        items={["Import your notes from a Markdown folder.", "Invite a teammate: they get their own sign-in.", "Turn on two-step sign-in in Settings, Security."]}
      />
      <EmailText tone="muted" size="sm">The link works for 24 hours. Questions? Reply to this email and a person answers.</EmailText>
    </EmailLayout>
  );
}

function PasswordReset() {
  return (
    <EmailLayout
      subject="Reset your Brightloop password"
      preheader="Use this link within an hour to choose a new password."
      brand={analytics}
      footer={
        <EmailFooter
          reason="You get this because someone asked to reset the password of the Brightloop account for this address."
          {...legal("Brightloop GmbH", "Torstraße 140, 10119 Berlin, Germany")}
        />
      }
    >
      <EmailHeading>Reset your password</EmailHeading>
      <EmailText>Choose a new password with the button below. The link works once and expires in 1 hour.</EmailText>
      <EmailButton href="https://brightloop.example/reset?token=93be" fallback="Button not working? Paste this link into your browser:">
        Choose a new password
      </EmailButton>
      <EmailCallout tone="info">Did not ask for this? Your password has not changed and you can ignore this email.</EmailCallout>
    </EmailLayout>
  );
}

function NewSignIn() {
  return (
    <EmailLayout
      subject="New sign-in to your Tallyfold account"
      preheader="Someone signed in from Chrome on Windows near Porto. Was it you?"
      brand={finance}
      footer={
        <EmailFooter
          reason="You get this because a new device signed in to your Tallyfold account. Security emails cannot be turned off."
          {...legal("Tallyfold S.A.", "Rua das Flores 21, 4050-262 Porto, Portugal")}
        />
      }
    >
      <EmailHeading>New sign-in to your account</EmailHeading>
      <EmailText>We noticed a sign-in from a device we have not seen before.</EmailText>
      <EmailFacts
        rows={[
          { label: "Device", value: "Chrome on Windows" },
          { label: "Near", value: "Porto, Portugal (approximate)" },
          { label: "IP address", value: "203.0.113.42" },
          { label: "At", value: when("2026-12-14T21:05:00Z", "en-GB") },
        ]}
      />
      <EmailText>**If this was you**, there is nothing to do.</EmailText>
      <EmailCallout tone="danger" title="Was it not you?">
        Secure your account now: we will sign out every device and ask you for a new password.
      </EmailCallout>
      <EmailButton href="https://tallyfold.example/security/lock?ref=ev_81">Secure my account</EmailButton>
    </EmailLayout>
  );
}

function OrderReceipt() {
  const items = [
    { name: "Linen throw", description: "Sage, 130 × 170 cm", quantity: 1, unitPrice: 64, imageSrc: photo("throw", 104, 104), imageAlt: "Linen throw in sage" },
    { name: "Stoneware mug", description: "Set of 2, sand", quantity: 2, unitPrice: 14, imageSrc: photo("mug", 104, 104), imageAlt: "Two sand-coloured mugs" },
  ];
  return (
    <EmailLayout
      subject="Order #40218 confirmed"
      preheader={`Thanks, Ana. Order #40218 is confirmed: ${formatCurrency(86.9, "EUR", "en-IE")}, arriving 17 to 19 December.`}
      brand={shop}
      locale="en-IE"
      footer={
        <EmailFooter
          reason="You get this because you placed an order at Oak & Thread. Order emails cannot be turned off."
          links={[{ label: "Returns", href: "https://oakandthread.example/returns" }, { label: "Help", href: "https://oakandthread.example/help" }]}
          {...legal("Oak & Thread S.L.", "Calle del Pez 8, 28004 Madrid, Spain")}
        />
      }
    >
      <EmailHeading>Thanks, your order is confirmed</EmailHeading>
      <EmailText>We will email you again when it ships. Order **#40218**, placed on {day("2026-12-14T10:00:00Z")}.</EmailText>
      <EmailItems currency="EUR" items={items} />
      <EmailTotals currency="EUR" subtotal={92} discount={10} shipping={4.9} tax={15.08} total={86.9} labels={{ tax: "VAT included (21%)" }} />
      <EmailColumns>
        <EmailColumn>
          <EmailAddress label="Ship to" name="Ana Ruiz" lines={["Calle Mayor 4, 3º B", "28013 Madrid", "Spain"]} />
        </EmailColumn>
        <EmailColumn>
          <EmailAddress label="Payment" lines={["Visa ending 4242", `Charged ${day("2026-12-14T10:00:00Z")}`]} />
        </EmailColumn>
      </EmailColumns>
      <EmailButton href="https://oakandthread.example/orders/40218" variant="outline">View your order</EmailButton>
    </EmailLayout>
  );
}

function PaymentDue() {
  return (
    <EmailLayout
      subject="Invoice INV-2291 is due on 20 December"
      preheader={`${formatCurrency(1250, "EUR", "en-IE")} is due in 6 days. Pay online in two minutes.`}
      brand={finance}
      locale="en-IE"
      footer={
        <EmailFooter
          reason="You get this because Lumen Works sends invoices to this address through Tallyfold."
          preferencesHref="https://tallyfold.example/settings/reminders"
          preferencesLabel="Reminder settings"
          {...legal("Tallyfold S.A.", "Rua das Flores 21, 4050-262 Porto, Portugal")}
        />
      }
    >
      <EmailHeading>Your invoice is due soon</EmailHeading>
      <EmailText>Lumen Works sent you invoice **INV-2291**. It is due in 6 days.</EmailText>
      <EmailFacts
        valueAlign="end"
        rows={[
          { label: "Amount due", value: formatCurrency(1250, "EUR", "en-IE") },
          { label: "Due date", value: day("2026-12-20T12:00:00Z") },
          { label: "For", value: "Website maintenance, November", strong: false },
        ]}
      />
      <EmailButton href="https://tallyfold.example/pay/INV-2291">Pay {formatCurrency(1250, "EUR", "en-IE")}</EmailButton>
      <EmailText tone="muted" size="sm">Prefer a bank transfer? IBAN PT50 0002 0123 1234 5678 9015 4, reference INV-2291.</EmailText>
    </EmailLayout>
  );
}

function PaymentFailed() {
  return (
    <EmailLayout
      subject="Your payment did not go through"
      preheader="We could not charge your card for Brightloop Team. Update it by 21 December to keep access."
      brand={analytics}
      locale="en-GB"
      footer={
        <EmailFooter
          reason="You get this because you are the billing contact for the Northwind workspace on Brightloop."
          {...legal("Brightloop GmbH", "Torstraße 140, 10119 Berlin, Germany")}
        />
      }
    >
      <EmailHeading>Your payment did not go through</EmailHeading>
      <EmailText>We tried to charge **{formatCurrency(49, "EUR", "en-GB")}** for the Team plan on 14 December, and your bank declined it.</EmailText>
      <EmailCallout tone="warning" title="Update your card by 21 December">
        We will try again in 3 days. After 21 December the workspace becomes read-only; nothing is deleted.
      </EmailCallout>
      <EmailFacts
        rows={[
          { label: "Card", value: "Mastercard ending 0451" },
          { label: "Reason from the bank", value: "Card expired" },
          { label: "Workspace", value: "Northwind" },
        ]}
      />
      <EmailButton href="https://brightloop.example/billing/payment-method">Update payment method</EmailButton>
    </EmailLayout>
  );
}

function InvoicePaid() {
  return (
    <EmailLayout
      subject="Payment received: INV-0107"
      preheader={`Thanks, we received ${formatCurrency(2400, "EUR", "en-IE")} for invoice INV-0107.`}
      brand={studio}
      locale="en-IE"
      footer={
        <EmailFooter
          reason="You get this because you paid an invoice from Studio Mira."
          {...legal("Studio Mira, Mira Costa", "Via dei Mille 14, 20129 Milan, Italy · VAT IT01234567890")}
        />
      }
    >
      <EmailCallout tone="success" label="Paid">
        We received your payment for invoice **INV-0107**. Thank you.
      </EmailCallout>
      <EmailHeading>Payment received</EmailHeading>
      <EmailItems
        currency="EUR"
        items={[
          { name: "Brand identity", description: "Logo, colours and type", quantity: 1, unitPrice: 1600 },
          { name: "Workshop", description: "Half day, on site", quantity: 2, unitPrice: 400 },
        ]}
      />
      <EmailTotals currency="EUR" subtotal={2400} tax={0} total={2400} labels={{ tax: "VAT (reverse charge)", total: "Paid" }} />
      <EmailButton href="https://studiomira.example/invoices/INV-0107.pdf" variant="outline">Download the receipt (PDF)</EmailButton>
    </EmailLayout>
  );
}

function ShippingUpdate() {
  return (
    <EmailLayout
      subject="Your order is out for delivery"
      preheader="Order #40218 arrives today between 14:00 and 16:00."
      brand={shop}
      footer={
        <EmailFooter
          reason="You get this because you placed an order at Oak & Thread."
          preferencesHref="https://oakandthread.example/settings/notifications"
          {...legal("Oak & Thread S.L.", "Calle del Pez 8, 28004 Madrid, Spain")}
        />
      }
    >
      <EmailHeading>Arriving today</EmailHeading>
      <EmailText>Order **#40218** is on the van. Expect it between **14:00 and 16:00**.</EmailText>
      <EmailProgress
        current={2}
        steps={[
          { label: "Ordered", detail: "14 Dec" },
          { label: "Shipped", detail: "15 Dec" },
          { label: "Out for delivery", detail: "Today" },
          { label: "Delivered" },
        ]}
      />
      <EmailFacts
        rows={[
          { label: "Carrier", value: "Rápido Express" },
          { label: "Tracking number", value: "RX 4410 2291 08" },
        ]}
      />
      <EmailButton href="https://oakandthread.example/track/RX4410229108">Track the parcel</EmailButton>
      <EmailText tone="muted" size="sm">Not home? The driver leaves it at the nearest pick-up point and texts you the address.</EmailText>
    </EmailLayout>
  );
}

function BookingConfirmation() {
  return (
    <EmailLayout
      subject="Booking confirmed: Casa Ribera, 3 to 7 March"
      preheader="4 nights for 2 guests. Check-in from 15:00. Your host is Lucía."
      brand={stay}
      locale="en-GB"
      footer={
        <EmailFooter
          reason="You get this because you booked a stay at Casa Ribera."
          links={[{ label: "Cancellation policy", href: "https://casaribera.example/policy" }]}
          {...legal("Casa Ribera", "Carrer de la Riba 3, 17255 Begur, Spain")}
        />
      }
    >
      <EmailImage src={photo("casa-ribera", 1072, 560)} alt="The terrace of Casa Ribera looking over the bay" width={536} height={280} />
      <EmailHeading>Your stay is booked</EmailHeading>
      <EmailText>Lucía is looking forward to having you. Booking reference **CR-7731**.</EmailText>
      <EmailColumns>
        <EmailColumn>
          <EmailSection tone="raised" spacing={0}>
            <EmailText tone="muted" size="sm" style={{ margin: 0 }}>Check-in</EmailText>
            <EmailText style={{ margin: 0, fontWeight: 700 }}>{day("2027-03-03T15:00:00Z")}</EmailText>
            <EmailText tone="muted" size="sm" style={{ margin: 0 }}>from 15:00</EmailText>
          </EmailSection>
        </EmailColumn>
        <EmailColumn>
          <EmailSection tone="raised" spacing={0}>
            <EmailText tone="muted" size="sm" style={{ margin: 0 }}>Check-out</EmailText>
            <EmailText style={{ margin: 0, fontWeight: 700 }}>{day("2027-03-07T11:00:00Z")}</EmailText>
            <EmailText tone="muted" size="sm" style={{ margin: 0 }}>by 11:00</EmailText>
          </EmailSection>
        </EmailColumn>
      </EmailColumns>
      <EmailFacts
        valueAlign="end"
        rows={[
          { label: "Guests", value: "2 adults" },
          { label: "4 nights", value: formatCurrency(520, "EUR", "en-GB"), strong: false },
          { label: "Cleaning", value: formatCurrency(45, "EUR", "en-GB"), strong: false },
          { label: "Total paid", value: formatCurrency(565, "EUR", "en-GB") },
        ]}
      />
      <EmailAddress label="Address" lines={["Carrer de la Riba 3", "17255 Begur, Girona, Spain"]} />
      <EmailButton href="https://casaribera.example/bookings/CR-7731">Manage booking</EmailButton>
      <EmailText tone="muted" size="sm">Free cancellation until {day("2027-02-24T12:00:00Z")}.</EmailText>
    </EmailLayout>
  );
}

function TeamInvitation() {
  return (
    <EmailLayout
      subject="Jonas invited you to Northwind on Brightloop"
      preheader="Join the Northwind workspace to see its dashboards. The invitation expires in 7 days."
      brand={analytics}
      footer={
        <EmailFooter
          reason="You get this because Jonas Weber (jonas@northwind.example) invited this address. If you do not know them, ignore this email."
          {...legal("Brightloop GmbH", "Torstraße 140, 10119 Berlin, Germany")}
        />
      }
    >
      <EmailHeading>Join Northwind on Brightloop</EmailHeading>
      <EmailText>**Jonas Weber** invited you to the Northwind workspace as an **Editor**. You will be able to build dashboards and share reports.</EmailText>
      <EmailButton href="https://brightloop.example/invite/9d2f">Accept invitation</EmailButton>
      <EmailText tone="muted" size="sm">The invitation expires in 7 days. 14 people are already in this workspace.</EmailText>
    </EmailLayout>
  );
}

function WeeklyDigest() {
  const updates = [
    { name: "Shared folders", line: "give a whole team access in one step", href: "https://fernhill.example/changelog/shared-folders" },
    { name: "Faster search", line: "results now appear as you type", href: "https://fernhill.example/changelog/search" },
    { name: "Dark theme on Android", line: "follows your phone's setting", href: "https://fernhill.example/changelog/android" },
  ];
  return (
    <EmailLayout
      subject="Your week at Fernhill"
      preheader="128 notes, 3 updates and one tip from the week of 7 December."
      brand={notes}
      footer={
        <EmailFooter
          reason="You get this because you subscribed to the weekly summary for the Northwind team."
          unsubscribeHref="https://fernhill.example/unsubscribe?list=weekly"
          preferencesHref="https://fernhill.example/settings/email"
          {...legal("Fernhill Ltd", "12 Rue des Tanneurs, 69002 Lyon, France")}
        />
      }
    >
      <EmailText tone="muted" size="sm" style={{ margin: "0 0 6px" }}>Week 50 · 7 to 13 December 2026</EmailText>
      <EmailHeading>Your week at Fernhill</EmailHeading>
      <EmailColumns gap={12}>
        {[
          { label: "Notes created", value: 128 },
          { label: "Comments", value: 1342 },
          { label: "People active", value: 14 },
        ].map((s) => (
          <EmailColumn key={s.label}>
            <EmailSection tone="raised" spacing={0} padding={14}>
              <EmailText style={{ margin: 0, fontSize: 24, lineHeight: "30px", fontWeight: 700 }}>{formatNumber(s.value)}</EmailText>
              <EmailText tone="muted" size="sm" style={{ margin: 0 }}>{s.label}</EmailText>
            </EmailSection>
          </EmailColumn>
        ))}
      </EmailColumns>
      <EmailHeading level={2}>What is new</EmailHeading>
      <EmailList
        items={updates.map((u) => (
          <>
            <EmailLink href={u.href} style={{ fontWeight: 600 }}>{u.name}</EmailLink>: {u.line}.
          </>
        ))}
      />
      <EmailButton href="https://fernhill.example/changelog" variant="outline">Read the changelog</EmailButton>
      <EmailDivider />
      <EmailHeading level={3}>Tip of the week</EmailHeading>
      <EmailText>Press **/** in any note to insert a table, a checklist or an image.</EmailText>
    </EmailLayout>
  );
}

function Newsletter() {
  const stories = [
    { title: "Winter greens, three ways", line: "Kale, chard and cavolo nero from one pan.", seed: "greens", href: "https://slowkitchen.example/greens" },
    { title: "The case for a slower stock", line: "Six hours, one onion and patience.", seed: "stock", href: "https://slowkitchen.example/stock" },
  ];
  return (
    <EmailLayout
      subject="Issue 48: bread that waits for you"
      preheader="A no-knead loaf, winter greens and a slower stock."
      brand={kitchen}
      footer={
        <EmailFooter
          reason="You get this because you subscribed to The Slow Kitchen at slowkitchen.example."
          unsubscribeHref="https://slowkitchen.example/unsubscribe?u=a81"
          preferencesHref="https://slowkitchen.example/preferences?u=a81"
          links={[{ label: "View in browser", href: "https://slowkitchen.example/issues/48" }]}
          social={[
            { label: "Instagram", href: "https://instagram.example/slowkitchen" },
            { label: "Mastodon", href: "https://mastodon.example/@slowkitchen" },
          ]}
          {...legal("The Slow Kitchen", "PO Box 118, 1000 Brussels, Belgium")}
        />
      }
    >
      <EmailText tone="muted" size="sm" style={{ margin: "0 0 6px" }}>Issue 48 · 14 December 2026</EmailText>
      <EmailHeading>Bread that waits for you</EmailHeading>
      <EmailImage src={photo("loaf", 1072, 600)} alt="A round loaf with a dark, cracked crust on a wooden board" width={536} height={300} />
      <EmailText>This week's loaf needs four minutes of work and a night in the fridge. The dough does the rest while you sleep, and it bakes in a pot you already own.</EmailText>
      <EmailButton href="https://slowkitchen.example/no-knead-loaf">Read the recipe</EmailButton>
      <EmailDivider />
      <EmailHeading level={2}>Also this week</EmailHeading>
      <EmailColumns>
        {stories.map((s) => (
          <EmailColumn key={s.seed}>
            <EmailImage src={photo(s.seed, 512, 320)} alt={s.title} width={256} height={160} href={s.href} spacing={10} />
            <EmailText style={{ margin: "0 0 4px", fontWeight: 700 }}>
              <EmailLink href={s.href} style={{ textDecoration: "none" }}>{s.title}</EmailLink>
            </EmailText>
            <EmailText tone="muted" size="sm" style={{ margin: 0 }}>{s.line}</EmailText>
          </EmailColumn>
        ))}
      </EmailColumns>
      <EmailCallout tone="info" label="From the mailbag">
        Can you freeze the dough? Yes: after the first rise, for up to a month. Thaw it overnight in the fridge.
      </EmailCallout>
    </EmailLayout>
  );
}

export interface EmailTemplate {
  label: string;
  /** What kind of product sends it. */
  domain: string;
  render: () => ReactElement;
}

export const emailTemplates: Record<string, EmailTemplate> = {
  "sign-in-code": { label: "Sign-in code", domain: "Notes app", render: () => <SignInCode /> },
  "magic-link": { label: "Magic link", domain: "Analytics SaaS", render: () => <MagicLink /> },
  "verify-email": { label: "Verify email", domain: "Notes app", render: () => <VerifyEmail /> },
  "password-reset": { label: "Password reset", domain: "Analytics SaaS", render: () => <PasswordReset /> },
  "new-sign-in": { label: "New sign-in alert", domain: "Finance app", render: () => <NewSignIn /> },
  "order-receipt": { label: "Order receipt", domain: "Store", render: () => <OrderReceipt /> },
  "payment-due": { label: "Payment due", domain: "Invoicing", render: () => <PaymentDue /> },
  "payment-failed": { label: "Payment failed", domain: "Subscription", render: () => <PaymentFailed /> },
  "invoice-paid": { label: "Invoice paid", domain: "Freelancer", render: () => <InvoicePaid /> },
  "shipping-update": { label: "Shipping update", domain: "Store", render: () => <ShippingUpdate /> },
  "booking-confirmation": { label: "Booking confirmed", domain: "Holiday rental", render: () => <BookingConfirmation /> },
  "team-invitation": { label: "Team invitation", domain: "Analytics SaaS", render: () => <TeamInvitation /> },
  "weekly-digest": { label: "Weekly digest", domain: "Notes app", render: () => <WeeklyDigest /> },
  newsletter: { label: "Newsletter", domain: "Food publication", render: () => <Newsletter /> },
};
