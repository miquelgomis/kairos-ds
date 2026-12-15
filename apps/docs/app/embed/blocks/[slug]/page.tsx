import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { blockHref, blocks, getBlock } from "../../../../lib/blocks";
import { BlockEmbed } from "../block-embed";

/**
 * A block on its own page, for the device frame on /docs/blocks/[slug] and the
 * thumbnails on /docs/blocks. Media queries inside see the frame's width.
 * Not for search engines: the docs page is the canonical one.
 */
/** Unknown slugs get the static root 404, not the client error shell. */
export const dynamicParams = false;

export function generateStaticParams() {
  return blocks.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const b = getBlock(slug);
  if (!b) return {};
  return {
    title: `${b.title} preview`,
    robots: { index: false, follow: true },
    alternates: { canonical: blockHref(slug) },
  };
}

export default async function BlockEmbedPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = getBlock(slug);
  if (!b) notFound();
  return (
    <>
      {/* A frame shows the block alone: no site footer, and the body hugs its content so the parent can measure it. */}
      <style>{`[data-slot="site-footer"]{display:none}body{min-height:0}`}</style>
      <main aria-label={b.title}>
        <BlockEmbed slug={slug} kind={b.kind} />
      </main>
    </>
  );
}
