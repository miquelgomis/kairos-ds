import type { Metadata } from "next";
import { DemoStrip } from "../_components/demo-strip";
import { AdminDashboard } from "./admin-dashboard";

export const metadata: Metadata = { title: "Back office", alternates: { canonical: "/demo/admin" } };

export default function AdminDemoPage() {
  return (
    <>
      <DemoStrip current="/demo/admin" />
      <AdminDashboard />
    </>
  );
}
