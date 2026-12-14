import { componentFamilies, getComponent, groupOf } from "../../../../lib/docs";
import { ogContentType, ogSize, renderCard, type CardShape } from "../../../_og/card";

const shapeOf: Record<string, CardShape> = { "Core components": "core", "Agent components": "agent", Kits: "kits" };

function describe(slug: string) {
  const c = getComponent(slug);
  if (!c) return undefined;
  const group = groupOf(c);
  const family = componentFamilies.find((f) => (f.groups as string[]).includes(group))?.title ?? (c.kind === "agent" ? "Agent components" : "Core components");
  return { c, group, family, shape: shapeOf[family] ?? "core" };
}

export function generateImageMetadata({ params }: { params: { slug: string } }) {
  const d = describe(params.slug);
  return [
    {
      id: "card",
      size: ogSize,
      contentType: ogContentType,
      alt: d ? `${d.c.name}, a ${d.family.replace(/ components$/, "").toLowerCase()} component in Kairos: ${d.c.summary}` : "Kairos component",
    },
  ];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = describe(slug);
  if (!d) return renderCard({ title: "Kairos", overline: "Components", description: "Design system parts for React, Next.js and Tailwind.", shape: "core", path: "/docs" });
  return renderCard({
    title: d.c.name,
    overline: `${d.family.replace(/ components$/, "")} · ${d.group}`,
    description: d.c.summary,
    shape: d.shape,
    path: `/docs/components/${slug}`,
  });
}
