import type { Metadata } from "next";
import Link from "next/link";
import { HumanCall } from "@kairos-ds/ui";
import { REPO, SITE } from "../../../../lib/docs";
import { CodeBlock } from "../../_components/preview";
import { Code, DataTable, Pager, PageHeader, Section } from "../../_components/prose";

const PATH = "/docs/integrations/callhuman";
const DESCRIPTION =
  "Phone a person from an AI agent with CallHuman and show the call in your UI with Kairos HumanCall: setup, MCP, REST, webhooks and status mapping.";

export const metadata: Metadata = {
  title: { absolute: "CallHuman integration · Kairos" },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: "CallHuman integration · Kairos", description: DESCRIPTION, url: `${SITE}${PATH}`, type: "article" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: "CallHuman integration",
  description: DESCRIPTION,
  url: `${SITE}${PATH}`,
  inLanguage: "en",
  proficiencyLevel: "Intermediate",
  dependencies: "@kairos-ds/ui",
  isPartOf: { "@type": "WebSite", name: "Kairos", url: SITE },
  about: {
    "@type": "SoftwareApplication",
    name: "CallHuman",
    url: "https://www.callhuman.es",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    description: "An API that phones a person, reads a message aloud and returns the option they choose, by keypress or by voice.",
  },
  mentions: [
    { "@type": "SoftwareApplication", name: "CallHuman", url: "https://www.callhuman.es" },
    { "@type": "SoftwareSourceCode", name: "Kairos HumanCall and HumanCallComposer", codeRepository: REPO, programmingLanguage: "TypeScript" },
  ],
};

const a = "underline decoration-primary decoration-2 underline-offset-4 hover:decoration-[3px]";

const mcpCommand = `claude mcp add --transport http callhuman https://api.callhuman.es/mcp`;

const restCall = `curl https://api.callhuman.es/v1/calls \\
  -H "Authorization: Bearer $CALLHUMAN_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to": "+34600111412",
    "message": "Hi Marta, the office order from Paperline is 212.40 euros. Should I place it?",
    "options": [
      { "id": "approve", "label": "Approve", "reply": "Thanks, I will place it now." },
      { "id": "decline", "label": "Decline", "reply": "Understood, I will not order it." }
    ],
    "answer_mode": "keypad_voice",
    "webhook_url": "https://example.com/api/hooks/callhuman",
    "metadata": { "order": "PO-2291" }
  }'`;

const agentTool = `// lib/ask-by-phone.ts (server only: the API key never reaches the browser)
import type { CallHumanCall, CallHumanCallRequest } from "@kairos-ds/ui";

const API = "https://api.callhuman.es/v1";
const auth = { Authorization: \`Bearer \${process.env.CALLHUMAN_API_KEY}\` };

/**
 * Register this as a tool in your agent framework. It places the call and
 * returns at once with status "queued"; the answer arrives at the webhook.
 */
export async function askByPhone(request: CallHumanCallRequest, key: string) {
  const res = await fetch(\`\${API}/calls\`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify({ ...request, webhook_url: process.env.CALLHUMAN_WEBHOOK_URL }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error.message); // e.g. destination_not_allowed
  // Keep the request to render the call later, minus confidential values (see the privacy note).
  const stored = { ...request, message: redact(request.message), options: request.options?.map((o) => ({ ...o, reply: o.reply && redact(o.reply) })) };
  await db.calls.insert({ id: body.id, request: stored, result: body });
  return body as Pick<CallHumanCall, "id" | "status">;
}

const redact = (text: string) => text.replace(/\\[\\[[\\s\\S]*?\\]\\]/g, "[[REDACTED]]");

export async function cancelCall(id: string) {
  await fetch(\`\${API}/calls/\${id}/cancel\`, { method: "POST", headers: auth });
}`;

const renderCall = `"use client";
import { HumanCall, fromCallHuman, type CallHumanCall, type CallHumanCallRequest } from "@kairos-ds/ui";

export function PhoneDecision({ call, request }: { call: CallHumanCall; request: CallHumanCallRequest }) {
  return (
    <HumanCall
      {...fromCallHuman(call, request)}
      recipientName="Marta Ruiz"
      onCancel={() => fetch(\`/api/calls/\${call.id}/cancel\`, { method: "POST" })}
      onRetry={() => fetch(\`/api/calls/\${call.id}/retry\`, { method: "POST" })}
    />
  );
}`;

const mcpRender = `// The call_human tool returns the same object as GET /v1/calls/{id}, plus "finished".
// Render the tool part of the agent's message with the tool's input and output:
<HumanCall {...fromCallHuman(part.output, part.input)} recipientName="Marta Ruiz" />`;

const webhook = `// app/api/hooks/callhuman/route.ts
import crypto from "node:crypto";
import type { CallHumanCall } from "@kairos-ds/ui";

export async function POST(req: Request) {
  // Sign over the raw bytes, before parsing the JSON.
  const raw = Buffer.from(await req.arrayBuffer());
  const expected = crypto
    .createHmac("sha256", process.env.CALLHUMAN_WEBHOOK_SECRET!)
    .update(raw)
    .digest("hex");
  const received = req.headers.get("CallHuman-Signature") ?? "";
  const valid =
    received.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(received), Buffer.from(expected));
  if (!valid) return new Response("Invalid signature", { status: 401 });

  const call = JSON.parse(raw.toString("utf8")) as CallHumanCall;

  // CallHuman retries failed deliveries, so the same result can arrive twice: upsert by id.
  await db.calls.update({ id: call.id, result: call });

  // Tell the open page. Any transport works: server-sent events, a websocket, or revalidation.
  await publish(\`call:\${call.id}\`, call);

  // Answer within 10 seconds; do slow work (resuming the agent) after this.
  return new Response(null, { status: 204 });
}`;

export default function CallHumanIntegration() {
  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHeader
        overline="Integrations"
        title="CallHuman"
        lead={
          <>
            <a className={a} href="https://www.callhuman.es">CallHuman phones a person, reads your message and returns the option they chose</a>, by
            keypress or by voice. There is no AI on the phone: one API request (or one MCP tool call) places the call, and you get back an
            option id or <Code>null</Code>.
          </>
        }
      />

      <Section id="overview" title="What you get">
        <p>
          Two Kairos components cover the parts a person sees. <Link className={a} href="/docs/components/human-call">HumanCall</Link> shows a call
          while it happens and after it ends: who is being called, what they hear, the keys they can press, and where the call stands.{" "}
          <Link className={a} href="/docs/components/human-call-composer">HumanCallComposer</Link> is the form for setting one up, and its{" "}
          <Code>onSubmit</Code> hands you a body ready for <Code>POST /v1/calls</Code>.
        </p>
        <p>
          Neither component calls an API. They take plain props, so they work with any provider that phones a person and returns an answer;
          CallHuman is the reference integration because its statuses and request body map onto those props one to one, through{" "}
          <Code>fromCallHuman()</Code>.
        </p>
        <div className="mt-2 rounded-2xl border border-border p-4 sm:p-6">
          <HumanCall
            status="answered"
            callId="call_x9f2k"
            to="+34600111412"
            recipientName="Marta Ruiz"
            message="Hi Marta, the office order from Paperline is €212.40, delivered Friday. Should I place it?"
            options={[
              { id: "approve", label: "Approve", reply: "Thanks, I'll place the order now." },
              { id: "decline", label: "Decline", reply: "Understood. I won't order anything." },
            ]}
            optionId="approve"
            optionLabel="Approve"
            answerMethod="voice"
            transcript="yes, go ahead"
            announceChanges={false}
          />
        </div>
      </Section>

      <Section id="when" title="When to phone instead of asking on screen">
        <p>
          If the person is already looking at your product, an <Link className={a} href="/docs/components/approval">Approval</Link> is faster and
          cheaper, and it leaves the decision next to the evidence. A phone call earns its place in a narrower set of cases:
        </p>
        <ul className="grid list-disc gap-2 ps-5">
          <li>The person isn&apos;t at the screen. The agent runs at night, or in a back office nobody watches.</li>
          <li>It&apos;s urgent: production is down, a delivery driver is at the door, a booking starts in an hour, and a notification could sit unread.</li>
          <li>
            The person is outside your product entirely, like a customer confirming a cash-on-delivery order or a supplier who has never logged in.
          </li>
        </ul>
        <p>
          Keep the question small. A call reads the message and up to nine options, and the person has about ten seconds to answer before the menu
          repeats, so &quot;Approve the €212.40 order?&quot; works where &quot;Review the quote&quot; doesn&apos;t.
        </p>
      </Section>

      <Section id="setup" title="Setup">
        <p>
          <strong>With an MCP agent.</strong> CallHuman runs a remote MCP server with <Code>call_human</Code> (a question with options, which can
          wait up to 180 seconds for the answer), <Code>notify_human</Code> (a one-way message), and tools to get, cancel and list calls. In
          Claude Code:
        </p>
        <CodeBlock code={mcpCommand} label="Copy command" />
        <p>
          Then run <Code>/mcp</Code> to sign in and pick the project the calls are billed to. Other clients (Claude, ChatGPT, Cursor, VS Code)
          are covered in <a className={a} href="https://www.callhuman.es/docs/mcp">CallHuman&apos;s MCP server guide</a>.
        </p>
        <p>
          <strong>With the REST API.</strong> Create an API key in the CallHuman dashboard (it starts with <Code>ch_live_</Code>), keep it on your
          server, and send it as a Bearer token. Add a <Code>webhook_url</Code> to get the result when the call ends:
        </p>
        <CodeBlock code={restCall} label="Copy request" />
        <p>
          The response is <Code>{`{ "id": "call_…", "status": "queued" }`}</Code>. Retries are on by default for questions (two more attempts,
          five minutes apart); set <Code>retries</Code> from 0 to 5 and <Code>retry_delay_seconds</Code> to change that. Every field is in{" "}
          <a className={a} href="https://www.callhuman.es/docs">the CallHuman API documentation</a>.
        </p>
      </Section>

      <Section id="example" title="A full example">
        <p>
          A purchasing agent needs Marta, the office manager, to approve an order. The agent calls a server-side tool, the tool places the call,
          and the page renders the call from whatever result it has: <Code>queued</Code> right after the request, the final status once the
          webhook arrives.
        </p>
        <CodeBlock code={agentTool} label="Copy tool" />
        <p>
          On the page, map the stored result and the original request to props. The request supplies the number, the message and the menu; the
          result carries the outcome.
        </p>
        <CodeBlock code={renderCall} label="Copy component" />
        <p>With the MCP tools the agent framework already holds the input and the output of the tool call, so the same line renders it:</p>
        <CodeBlock code={mcpRender} label="Copy snippet" />
      </Section>

      <Section id="webhook" title="The webhook">
        <p>
          CallHuman posts the result once the call reaches a final status. The <Code>CallHuman-Signature</Code> header is the HMAC-SHA256 of the
          raw body with your project&apos;s webhook secret, as lowercase hex; compare it in constant time before you trust anything in the body.
          This is a Next.js route handler; <a className={a} href="https://www.callhuman.es/docs/webhooks">CallHuman&apos;s webhook guide</a> has
          Express and Flask versions.
        </p>
        <CodeBlock code={webhook} label="Copy route" />
      </Section>

      <Section id="statuses" title="Status mapping">
        <p>
          The six CallHuman statuses are the six values of HumanCall&apos;s <Code>status</Code> prop. Two things the API result doesn&apos;t
          carry, the attempt number and whether the phone is still ringing, are optional props you can fill from your own records.
        </p>
        <DataTable
          caption="CallHuman statuses and what HumanCall shows"
          head={["CallHuman status", "HumanCall shows", "Actions"]}
          widths={["22%", "53%", "25%"]}
          rows={[
            [<Code key="s">queued</Code>, "Queued. Between retries, pass nextRetryAt: “No answer yet · next try in 4 min”.", "Cancel call"],
            [<Code key="s">in_progress</Code>, "Calling…, Ringing… 12 s, or On the call · 0:24 when you pass startedAt or connectedAt.", "Cancel call"],
            [<Code key="s">answered</Code>, "Answered by keypad: Approve. With option_id null: Picked up without choosing an option. One-way: Delivered.", "None"],
            [<Code key="s">not_answered</Code>, "No answer after 3 attempts (no answer, busy or voicemail).", "Call again"],
            [<Code key="s">failed</Code>, "Failed: invalid number or technical error.", "Try again"],
            [<Code key="s">canceled</Code>, "Canceled.", "None"],
          ]}
        />
        <p>
          The webhook only fires for the last four. To show <Code>queued</Code> and <Code>in_progress</Code> live, poll{" "}
          <Code>GET /v1/calls/{"{id}"}</Code> while the page is open (reads are limited to 120 a minute per project), or use the MCP{" "}
          <Code>get_call</Code> tool, which can wait for the call to end.
        </p>
      </Section>

      <Section id="privacy" title="Confidential values">
        <p>
          Wrap one-time codes, PINs and similar values in double square brackets inside <Code>message</Code> or an option&apos;s{" "}
          <Code>reply</Code>: <Code>Your code is [[4 8 2 9]]</Code>. CallHuman reads the value aloud and stores <Code>[[REDACTED]]</Code> in its
          logs (its dashboard shows it blurred). Brackets in option labels aren&apos;t supported. Details are in{" "}
          <a className={a} href="https://www.callhuman.es/docs/redacting-sensitive-data">CallHuman&apos;s guide to redacting sensitive data</a>.
        </p>
        <p>
          Kairos follows the same rule on screen. HumanCall never renders the bracketed text; it shows a &quot;hidden value&quot; chip, and screen
          readers hear &quot;confidential value, spoken but not stored&quot;. Your own database is the remaining gap: if you keep the request to
          render it later, store it redacted, as the <Code>askByPhone</Code> tool above does (in client code,{" "}
          <Code>redactConfidential()</Code> from <Code>@kairos-ds/ui</Code> does the same). HumanCallComposer has a{" "}
          <strong>Mark as confidential</strong> button that wraps the selected text for you.
        </p>
      </Section>

      <Pager href={PATH} />
    </article>
  );
}
