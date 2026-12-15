import type { Metadata } from "next";
import { DemoStrip } from "../_components/demo-strip";
import { AgentConsole } from "./agent-console";

export const metadata: Metadata = { title: "Support agent", alternates: { canonical: "/demo/agent" } };

export default function AgentDemoPage() {
  return (
    <>
      <DemoStrip current="/demo/agent" />
      <AgentConsole />
    </>
  );
}
