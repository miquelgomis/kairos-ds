import type { Metadata } from "next";
import { NotFoundHelp } from "../_components/not-found-help";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This address has no page in the Kairos docs. Closest matches, search and links to the docs.",
};

/** Rendered inside the docs layout, so the sidebar and header stay. */
export default function DocsNotFound() {
  return <NotFoundHelp />;
}
