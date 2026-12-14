import { pages, type PagePath } from "../../lib/pages";
import { renderCard } from "./card";

/** Social card for a hand-written page, from its entry in lib/pages.ts. */
export function pageCard(path: PagePath) {
  const p = pages[path];
  return {
    alt: `${p.title}, Kairos design system. ${p.description}`,
    render: () => renderCard({ title: p.title, overline: p.overline, description: p.description, shape: p.shape, path }),
  };
}
