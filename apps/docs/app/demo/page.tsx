import { Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@kairos-ds/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { editorialArt, notebookArt } from "./_components/art";
import { DemoStrip } from "./_components/demo-strip";

export const metadata: Metadata = {
  title: { absolute: "Demos · Kairos" },
  alternates: { canonical: "/demo" },
};

const items = [
  {
    href: "/demo/agent",
    kind: "Agent console",
    title: "Halden Ferries support",
    summary: "An agent works a customer's rebooking: it reads the booking, checks the fare rules, and stops for a person before it refunds money.",
    uses: ["Conversation", "StepList", "ToolCall", "Thinking", "Approval", "PromptInput", "Timeline"],
    art: editorialArt(3, ["#0f3b3a", "#2a7f78", "#f2c14e", "#0a2726"]),
  },
  {
    href: "/demo/admin",
    kind: "Back office",
    title: "Quire admin",
    summary: "The shop's back office: revenue and orders at a glance, a filterable order table, stock that needs attention and what the team did today.",
    uses: ["Sidebar", "Stat", "DonutChart", "BarList", "DataTable", "Timeline", "UserMenu"],
    art: editorialArt(7, ["#1d2340", "#4b5bd6", "#e7e3f8", "#11152a"]),
  },
  {
    href: "/demo/store",
    kind: "E-commerce",
    title: "Quire, notebooks made slowly",
    summary: "A small stationery shop: filters, a product grid, wishlists and a cart that slides in, counts toward free shipping and checks out.",
    uses: ["SiteHeader", "ProductCard", "FilterPanel", "SortSelect", "CartSheet", "Price", "Footer"],
    art: notebookArt("#b3264a", "#f3e7dc", "#1b1b1b"),
  },
  {
    href: "/demo/journal",
    kind: "Editorial",
    title: "Longhand, a journal about writing by hand",
    summary: "A long read with a pull quote, figures and an author note, then more stories in a featured list.",
    uses: ["Prose", "Blockquote", "Figure", "BlogCard", "BlogList", "NewsletterForm"],
    art: editorialArt(11, ["#f4efe6", "#e2725b", "#2b2b2b", "#d9cbb4"]),
  },
];

export default function DemosPage() {
  return (
    <>
      <DemoStrip />
      <main className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-12 px-5 py-14 sm:px-8 sm:py-20">
        <header className="grid max-w-3xl gap-4">
          <p className="text-overline text-muted-foreground">Kairos demos</p>
          <h1 className="font-display text-heading-1 text-balance">Four products, one design system</h1>
          <p className="text-body-lg text-muted-foreground text-pretty">
            The component pages show one part at a time. These show whole screens: an agent console, a back office, a shop
            and a magazine, each made only from Kairos components and tokens. They follow the
            theme and display settings you picked on the docs site.
          </p>
        </header>
        <ul className="grid gap-6 md:grid-cols-2">
          {items.map((d) => (
            <li key={d.href} className="grid">
              <Card className="overflow-hidden pt-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={d.art} alt="" className="aspect-[16/9] w-full object-cover" />
                <CardHeader>
                  <Badge variant="outline" className="w-fit">{d.kind}</Badge>
                  <CardTitle><h2>{d.title}</h2></CardTitle>
                  <CardDescription>{d.summary}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-caption text-muted-foreground">Built with {d.uses.join(", ")}.</p>
                </CardContent>
                <CardFooter>
                  <Button asChild variant="outline">
                    <Link href={d.href}>Open the {d.kind.toLowerCase()}</Link>
                  </Button>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
        <p className="text-body-sm text-muted-foreground">
          <Link href="/" className="link-fill text-foreground">Back to Kairos</Link> ·{" "}
          <a href="https://github.com/miquelgomis/kairos-ds/tree/main/apps/docs/app/demo" className="link-fill text-foreground">Source of these demos</a>
        </p>
      </main>
    </>
  );
}
