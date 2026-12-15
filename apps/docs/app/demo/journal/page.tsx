import {
  Avatar,
  AvatarFallback,
  BlogCard,
  BlogCardBody,
  BlogCardCategory,
  BlogCardDate,
  BlogCardExcerpt,
  BlogCardMedia,
  BlogCardMeta,
  BlogCardReadingTime,
  BlogCardTitle,
  BlogList,
  BlogListItem,
  Blockquote,
  Figure,
  FigureCaption,
  Prose,
} from "@kairos-ds/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { editorialArt } from "../_components/art";
import { DemoStrip } from "../_components/demo-strip";
import { JournalNewsletter } from "./newsletter";

export const metadata: Metadata = { title: "Journal", alternates: { canonical: "/demo/journal" } };

const palette = (seed: number) =>
  editorialArt(seed, (
    [
      ["#f4efe6", "#e2725b", "#2b2b2b", "#d9cbb4"],
      ["#e9efe8", "#2f5d50", "#f2c14e", "#c8d5c4"],
      ["#eef0f7", "#4b5bd6", "#1d2340", "#d4d8ee"],
      ["#f7ece6", "#b3264a", "#f2c14e", "#e7cfc2"],
    ] as const
  )[seed % 4] as unknown as [string, string, string, string]);

const more = [
  { title: "The case for a page a day", category: "Habits", date: "2026-12-08", minutes: 6, excerpt: "A diary that asks for one page asks for very little. That is why people keep it." },
  { title: "What 160 g paper is for", category: "Materials", date: "2026-11-30", minutes: 4, excerpt: "Weight, tooth and sizing, and why a heavier sheet is not always the better one." },
  { title: "Notes from a bindery in winter", category: "Makers", date: "2026-11-21", minutes: 9, excerpt: "Glue that won't set in the cold, thread waxed by hand, and the radio always on." },
];

/** An editorial page: a long read, then more stories. Static: it renders on the server. */
export default function JournalDemoPage() {
  return (
    <>
      <DemoStrip current="/demo/journal" />
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-between gap-3 px-5 py-6 sm:px-8">
          <Link href="/demo/journal" className="font-display text-heading-2 font-bold tracking-tight focus-ring rounded-sm">Longhand</Link>
          <p className="text-body-sm text-muted-foreground">A journal about writing by hand · Issue 38</p>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-16 px-5 py-12 sm:px-8 sm:py-16">
        <article className="grid grid-cols-[minmax(0,1fr)] gap-10">
          <header className="mx-auto grid w-full max-w-3xl gap-5">
            <p className="text-overline text-muted-foreground">Essay · 15 December 2026 · 8 min read</p>
            <h1 className="font-display text-heading-1 text-balance">Why we still write things down</h1>
            <p className="text-body-lg text-muted-foreground text-pretty">
              Every app on your phone can hold a note. People keep buying notebooks anyway. We asked six of them why.
            </p>
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback seed="Clara Webb">CW</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-label">Clara Webb</p>
                <p className="text-caption text-muted-foreground">Editor, Longhand</p>
              </div>
            </div>
          </header>

          <Figure className="mx-auto w-full max-w-4xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={palette(1)} alt="An abstract drawing: a green circle over a yellow block, like a sun over a field" className="aspect-[16/10] w-full rounded-2xl object-cover" />
            <FigureCaption label="Cover">Illustration for Longhand by the studio.</FigureCaption>
          </Figure>

          <Prose className="mx-auto w-full max-w-3xl">
            <p>
              Ask someone why they carry a notebook and the first answer is usually practical: the battery never runs out,
              it opens faster than an app, nobody sends you a notification from it. Ask again and the answer changes.
            </p>
            <p>
              A designer in Lisbon told us she sketches on paper because a pencil can&apos;t undo. A line she doesn&apos;t
              like stays on the page, and three pages later it is sometimes the one she needed. A nurse in Leeds writes
              his handover notes by hand and types them up after, because writing them slows him down enough to notice
              what he left out.
            </p>
            <h2>Slow on purpose</h2>
            <p>
              Researchers have argued for years about whether handwriting helps memory. The people we spoke to didn&apos;t
              cite studies. They described a feeling: that the page holds still while they think, where a screen keeps
              offering them somewhere else to be.
            </p>
            <Blockquote variant="pull" attribution={<>Ana Ruiz, <cite>illustrator</cite></>}>
              On paper I can only do one thing at a time. That turns out to be the point.
            </Blockquote>
            <p>
              None of them have given up their phones. Most keep both, and move between them without much thought: the
              calendar lives on the phone, the plan for the week lives in the notebook. What they share is a small
              ritual, the same pen, the same size of page, the same time of day.
            </p>
            <h2>What they carry</h2>
            <ul>
              <li>An A5 dot grid for anything that might become a drawing.</li>
              <li>A pocket notebook for lists that have to survive a supermarket.</li>
              <li>A page-a-day planner, filled in at night rather than in the morning.</li>
            </ul>
            <p>
              We&apos;ll keep asking. If you write things down and want to tell us why, the address is at the bottom of
              every issue.
            </p>
          </Prose>
        </article>

        <section aria-labelledby="more-title" className="grid gap-6">
          <h2 id="more-title" className="font-display text-heading-3">More from Longhand</h2>
          <BlogList layout="featured">
            {more.map((post, i) => (
              <BlogListItem key={post.title}>
                <BlogCard orientation={i === 0 ? "horizontal" : "vertical"}>
                  <BlogCardMedia>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={palette(i + 2)} alt="" />
                  </BlogCardMedia>
                  <BlogCardBody>
                    <BlogCardMeta>
                      <BlogCardCategory>{post.category}</BlogCardCategory>
                      <BlogCardDate date={post.date} />
                      <BlogCardReadingTime minutes={post.minutes} />
                    </BlogCardMeta>
                    <BlogCardTitle href="/demo/journal">{post.title}</BlogCardTitle>
                    <BlogCardExcerpt>{post.excerpt}</BlogCardExcerpt>
                  </BlogCardBody>
                </BlogCard>
              </BlogListItem>
            ))}
          </BlogList>
        </section>

        <section aria-labelledby="letter-title" className="grid gap-4 rounded-3xl bg-muted p-6 sm:p-10">
          <h2 id="letter-title" className="font-display text-heading-3">One letter a month</h2>
          <p className="max-w-prose text-body text-muted-foreground">The new issue, a reading list, and one question we&apos;d like you to answer by hand.</p>
          <JournalNewsletter />
        </section>
      </main>
    </>
  );
}
