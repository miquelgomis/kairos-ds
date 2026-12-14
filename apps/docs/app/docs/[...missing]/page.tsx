import { notFound } from "next/navigation";

/** Any /docs/* address without a page gets the docs 404 (with the sidebar), not the bare site one. */
export default function MissingDocsPage(): never {
  notFound();
}
