import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: { default: "Demos", template: "%s · Kairos demo" },
  description: "Four made-up products built only with Kairos components: a support agent, a back office, a shop and a journal.",
  // made-up shops and people: keep them out of search results
  robots: { index: false, follow: true },
};

export default function DemoLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh">{children}</div>;
}
