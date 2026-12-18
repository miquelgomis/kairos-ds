/**
 * Prerender every component the way a fresh create-next-app does, and fail if one can't be.
 *
 * A Next.js 16 app with `cacheComponents: true` (the create-next-app default) refuses to
 * prerender a Client Component that reads the clock (`Date.now()`, `new Date()`), randomness
 * (`Math.random()`) or crypto during its server render, unless a Suspense boundary sits above it.
 * The error only shows up in `next build` of the user's app, so this script builds one:
 *
 *   - one route per component (/c/<slug>), each rendering that component's docs demo
 *     (apps/docs/app/docs/_demos) with no Suspense and no client-only wrapper around it;
 *   - the demos' own clock and randomness reads are replaced by constants, so the only
 *     clock a page can read is the one inside a Kairos component (or a library it calls);
 *   - `@kairos-ds/ui` resolves to this package's dist, so build first.
 *
 * Run: pnpm --filter @kairos-ds/ui build && pnpm --filter @kairos-ds/ui check:prerender
 * About a minute on a laptop (most of it is `next build` of ~400 routes). Not part of `pnpm test`.
 * --keep leaves the generated app in packages/ui/.prerender to inspect.
 */
import { spawnSync } from "node:child_process";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const repo = join(root, "../..");
const demosDir = join(repo, "apps/docs/app/docs/_demos");
const out = join(root, ".prerender");
const manifest = JSON.parse(await readFile(join(root, "dist/manifest.json"), "utf8")) as { components: { slug: string; parts: { slot: string }[] }[] };

// Components whose page has no demo of their own: render the demo that uses them.
const borrowed: Record<string, string> = { "status-page-provider": "status-page" };

// Demos that draw nothing on the server for reasons of their own (the email demo renders its
// templates in an effect): render the component directly instead, from the root entry.
const replaced: Record<string, string> = {
  "email-preview": `<EmailPreview html="<p>Your order has shipped.</p>" text="Your order has shipped." subject="Order shipped" from="Shop <orders@shop.example>" />`,
};

/**
 * The demos read the clock themselves (relative dates, timers, ids). Replace those reads with
 * constants so a failure always points at a component, not at the docs code around it.
 */
function freeze(source: string): string {
  return source
    .replace(/\bnew Date\(\s*\)/g, "new Date(__FIXED_NOW)")
    .replace(/\bDate\.now\(\s*\)/g, "__FIXED_NOW")
    .replace(/\bMath\.random\(\s*\)/g, "__fixedRandom()")
    .replace(/\bperformance\.now\(\s*\)/g, "0")
    .replace(/\bcrypto\.randomUUID\(\s*\)/g, "__fixedId()")
    // The status demos draw after mount because their sample data is relative to load time.
    // Frozen, it no longer is: render them on the server like the rest.
    .replace(/Demo: clientOnly\(d\.Demo\)/g, "Demo: d.Demo");
}
const constants = `const __FIXED_NOW = ${Date.UTC(2026, 10, 20, 12)};\nlet __seed = 1;\nconst __fixedRandom = () => ((__seed = (__seed * 16807) % 2147483647) - 1) / 2147483646;\nconst __fixedId = () => \`00000000-0000-4000-8000-\${String(__seed++).padStart(12, "0")}\`;\n`;

await rm(out, { recursive: true, force: true });
await mkdir(join(out, "demos/_demos"), { recursive: true });
await mkdir(join(out, "demos/_components"), { recursive: true });
for (const file of await readdir(demosDir)) {
  const source = await readFile(join(demosDir, file), "utf8");
  const frozen = freeze(source);
  // Constants go after the "use client" directive, which must stay first.
  const withConstants = /^"use client";/.test(frozen) ? frozen.replace(/^"use client";\n/, `"use client";\n${constants}`) : constants + frozen;
  await writeFile(join(out, "demos/_demos", file), frozen === source ? source : withConstants);
}
// index.tsx wraps demos in the docs Preview (tabs, client-only gate); only its `demos` record is used here.
await writeFile(join(out, "demos/_components/preview.tsx"), `"use client";\nexport function Preview(): null {\n  return null;\n}\n`);

// The demos load media from the docs site (/demo/…: video, captions, audio). Served here too, so a page
// doesn't wait on 404s and a browser check sees the component as the docs show it.
await cp(join(repo, "apps/docs/public/demo"), join(out, "public/demo"), { recursive: true });

await mkdir(join(out, "app"), { recursive: true });
await writeFile(
  join(out, "app/layout.tsx"),
  // The root layout the installation page documents: providers, the Kairos CSS and its three fonts
  // (text width decides wrapping and overflow, which check:browser measures).
  `import "./globals.css";\nimport { DM_Mono, Funnel_Display, Funnel_Sans } from "next/font/google";\nimport { Toaster, TooltipProvider } from "@kairos-ds/ui";\n\nconst display = Funnel_Display({ subsets: ["latin"], variable: "--font-kairos-display", weight: "variable", display: "swap" });\nconst sans = Funnel_Sans({ subsets: ["latin"], variable: "--font-kairos-sans", weight: "variable", style: ["normal", "italic"], display: "swap" });\nconst mono = DM_Mono({ subsets: ["latin"], variable: "--font-kairos-mono", weight: ["400", "500"], display: "swap" });\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <html lang="en" data-theme="dark" data-intensity="subtle" className={\`\${display.variable} \${sans.variable} \${mono.variable}\`}>\n      <body>\n        <TooltipProvider>{children}</TooltipProvider>\n        <Toaster />\n      </body>\n    </html>\n  );\n}\n`,
);
// The CSS an app adds when it installs Kairos (check:browser looks at focus rings and layout).
await writeFile(join(out, "app/globals.css"), `@import "tailwindcss";\n@import "../../styles.css";\n\n@layer base {\n  html {\n    background: var(--background);\n    color: var(--foreground);\n    font-family: var(--font-sans);\n  }\n}\n`);
await writeFile(join(out, "postcss.config.mjs"), `export default { plugins: { "@tailwindcss/postcss": {} } };\n`);
await writeFile(
  join(out, "app/demo.tsx"),
  `"use client";\n\nimport { demos } from "../demos/_demos/index";\n\n// Straight into the page: no Suspense, no hydration gate, as in an app that uses the component as documented.\nexport function Demo({ slug }: { slug: string }) {\n  const demo = demos[slug];\n  if (!demo) throw new Error(\`No docs demo for "\${slug}"\`);\n  return <demo.Demo />;\n}\n`,
);
const missing: string[] = [];
const demoSources = (await Promise.all((await readdir(demosDir)).map((f) => readFile(join(demosDir, f), "utf8")))).join("\n");
for (const { slug } of manifest.components) {
  if (replaced[slug]) {
    const names = [...new Set([...replaced[slug].matchAll(/<([A-Z]\w*)/g)].map((m) => m[1]))];
    await mkdir(join(out, "app/c", slug), { recursive: true });
    await writeFile(join(out, "app/c", slug, "page.tsx"), `import { ${names.join(", ")} } from "@kairos-ds/ui";\n\nexport default function Page() {\n  return ${replaced[slug]};\n}\n`);
    continue;
  }
  const demo = borrowed[slug] ?? slug;
  if (!new RegExp(`^\\s+"?${demo}"?: \\{`, "m").test(demoSources)) {
    missing.push(slug);
    continue;
  }
  await mkdir(join(out, "app/c", slug), { recursive: true });
  await writeFile(join(out, "app/c", slug, "page.tsx"), `import { Demo } from "../../demo";\n\nexport default function Page() {\n  return <Demo slug="${demo}" />;\n}\n`);
}

await writeFile(
  join(out, "next.config.ts"),
  `import type { NextConfig } from "next";

const config: NextConfig = {
  // What create-next-app turns on: the setting that makes clock reads in render a build error.
  cacheComponents: true,
  // Report every failing route, not just the first.
  experimental: { prerenderEarlyExit: false },
  // The demos are type-checked by the docs app; this build is about rendering.
  typescript: { ignoreBuildErrors: true },
  turbopack: { root: ${JSON.stringify(repo)} },
};

export default config;
`,
);
await writeFile(
  join(out, "tsconfig.json"),
  JSON.stringify(
    {
      compilerOptions: {
        target: "ES2022",
        lib: ["dom", "dom.iterable", "esnext"],
        jsx: "react-jsx",
        module: "esnext",
        moduleResolution: "bundler",
        strict: false,
        skipLibCheck: true,
        noEmit: true,
        isolatedModules: true,
        // The package as an app installs it: its built entries.
        paths: { "@kairos-ds/ui": ["../dist/index.js"], "@kairos-ds/ui/*": ["../dist/*"] },
      },
      include: ["**/*.ts", "**/*.tsx"],
    },
    null,
    2,
  ),
);

const require = createRequire(import.meta.url);
const nextBin = join(dirname(require.resolve("next/package.json")), "dist/bin/next");
const started = Date.now();
const build = spawnSync(process.execPath, [nextBin, "build"], { cwd: out, encoding: "utf8", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, maxBuffer: 256 * 1024 * 1024 });
const log = (build.stdout ?? "") + (build.stderr ?? "");
const seconds = Math.round((Date.now() - started) / 1000);

// Next lists every route it could not prerender at the end ("/c/x/page: /c/x"); the reason is in an
// "Error: Route "/c/x": ..." block above it, followed by a stack. Keep the reason and the first frames.
const failures = new Map<string, string>();
for (const [, slug] of log.matchAll(/^\s+\/c\/([\w-]+)\/page: /gm)) failures.set(slug!, "failed to prerender (no reason printed; run with --keep and next build in .prerender)");
for (const block of log.split(/(?=^Error: Route "|^Error occurred prerendering)/m)) {
  const head = /^Error: Route "\/c\/([\w-]+)": (.*)$/m.exec(block);
  if (!head) continue;
  const frames = [...block.matchAll(/^\s+at (?:\S+ )?\(?([^()\s]+:\d+:\d+)\)?$/gm)].map((m) => m[1]!.replace(/^(\.\.\/)+/, "")).slice(0, 3);
  failures.set(head[1]!, `${head[2]!.replace(/^Next\.js encountered /, "")}${frames.map((f) => `\n    at ${f}`).join("")}`);
}

// A route that prerendered must show the demo: one that draws only after mount (or anything else
// that hides it on the server) would pass without testing anything. Closed overlays and hooks may
// show none of their own parts, so any element of the demo counts: a data-slot or some text.
const empty: string[] = [];
for (const c of manifest.components) {
  if (missing.includes(c.slug) || failures.has(c.slug)) continue;
  const html = await readFile(join(out, ".next/server/app/c", `${c.slug}.html`), "utf8").catch(() => "");
  const body = html
    .slice(html.indexOf("<body"))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<template[\s\S]*?<\/template>/g, "");
  const slots = [...body.matchAll(/data-slot="([^"]+)"/g)].map((m) => m[1]!).filter((s) => !s.startsWith("toast"));
  const text = body.replace(/<[^>]+>/g, "").trim();
  if (!slots.length && !text) empty.push(c.slug);
}

for (const [slug, reason] of [...failures].sort()) console.error(`✗ ${slug}: ${reason}`);
for (const slug of empty) console.error(`✗ ${slug}: prerendered empty: the demo drew nothing on the server (drawn after mount?), so nothing was checked`);
if (missing.length) console.warn(`no docs demo, not checked: ${missing.join(", ")}`);
const checked = manifest.components.length - missing.length;
if (build.status !== 0 && failures.size === 0) {
  console.error(log.split("\n").slice(-60).join("\n"));
  console.error(`prerender: next build failed before prerendering (${seconds}s)`);
  process.exitCode = 1;
} else {
  console.log(`prerender: ${checked} components, each on its own route without Suspense: ${failures.size} fail to prerender, ${empty.length} render nothing on the server (${seconds}s)`);
  process.exitCode = failures.size || empty.length ? 1 : 0;
}
if (process.argv.includes("--keep")) console.log(`kept ${out}`);
else await rm(out, { recursive: true, force: true });
