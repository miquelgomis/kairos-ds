import { blockHref, getBlock } from "../../../../lib/blocks";
import { ogContentType, ogSize, renderCard } from "../../../_og/card";

export function generateImageMetadata({ params }: { params: { slug: string } }) {
  const b = getBlock(params.slug);
  return [
    {
      id: "card",
      size: ogSize,
      contentType: ogContentType,
      alt: b ? `${b.title}, a Kairos ${b.kind === "email" ? "email template" : "block"} in ${b.category}: ${b.summary}` : "Kairos block",
    },
  ];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = getBlock(slug);
  if (!b) return renderCard({ title: "Blocks", overline: "Kairos", description: "Whole pages and emails built from Kairos components.", shape: "kits", path: "/docs/blocks" });
  return renderCard({
    title: b.title,
    overline: `Blocks · ${b.category}`,
    description: b.summary,
    shape: b.kind === "email" ? "wedge" : "kits",
    path: blockHref(slug),
  });
}
