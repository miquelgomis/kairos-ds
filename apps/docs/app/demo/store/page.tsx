import type { Metadata } from "next";
import { DemoStrip } from "../_components/demo-strip";
import { Storefront } from "./storefront";

export const metadata: Metadata = { title: "Shop", alternates: { canonical: "/demo/store" } };

export default function StoreDemoPage() {
  return (
    <>
      <DemoStrip current="/demo/store" />
      <Storefront />
    </>
  );
}
