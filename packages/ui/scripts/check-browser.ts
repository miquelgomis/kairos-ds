/**
 * Open every component's docs demo in a real Chromium and fail on bugs a user would hit.
 *
 * Builds the same one-route-per-component app as check-prerender (`next build` with
 * cacheComponents), serves it with `next start`, and visits /c/<slug> as a visitor on a phone
 * whose zone and language differ from the server's (America/Los_Angeles, de-DE, 390×844). The app is built and
 * served in UTC, as on a server, so a mismatch comes from a component, not from the build machine.
 * On each page it checks:
 *
 *   - errors: uncaught exceptions and console errors, hydration mismatches included;
 *   - a11y: axe violations of impact "critical" or "serious" (page-level rules left out: the
 *     route is a bare demo, not a page; label-content-name-mismatch too: experimental, and it
 *     flags date segments whose visible text is their value);
 *   - popups: every trigger (aria-haspopup / aria-expanded="false") opens from the keyboard;
 *     a menu, listbox or dialog closes on Escape and gives focus back to its trigger;
 *   - focus: the first 25 Tab stops each change the screen when focused (editor surfaces,
 *     which show the text cursor, left out);
 *   - overflow: the page (16px of padding, as in a layout) doesn't scroll sideways, left to
 *     right or right to left.
 *
 * Run: pnpm --filter @kairos-ds/ui build && pnpm --filter @kairos-ds/ui check:browser
 * Flags: --only=slug,slug  check just those; --skip-build  reuse .prerender from an earlier --keep;
 *        --keep  leave .prerender in place.
 * Accepted exceptions live in scripts/check-browser.allow.json as { "<slug>": { "<check>": "why" } }.
 */
import { spawn, spawnSync } from "node:child_process";
import { readFile, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = join(root, ".prerender");
const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith("--only="))?.slice(7).split(",");
const port = 4317;
const require = createRequire(import.meta.url);
const axeSource = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");
const allow = JSON.parse(await readFile(join(root, "scripts/check-browser.allow.json"), "utf8").catch(() => "{}")) as Record<string, Record<string, string>>;

if (!args.includes("--skip-build")) {
  const pre = spawnSync(process.execPath, [join(root, "scripts/check-prerender.ts"), "--keep"], { stdio: "inherit", env: { ...process.env, TZ: "UTC" } });
  if (pre.status !== 0) {
    console.error("check:browser: the prerender build failed; fix that first");
    process.exit(1);
  }
}

const nextBin = join(dirname(require.resolve("next/package.json")), "dist/bin/next");
const server = spawn(process.execPath, [nextBin, "start", "-p", String(port)], { cwd: out, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", TZ: "UTC" }, stdio: "pipe" });
await new Promise<void>((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("next start did not get ready in 60 s")), 60_000);
  server.stdout.on("data", (d: Buffer) => {
    if (/Ready|started server|Local:/i.test(String(d))) {
      clearTimeout(timer);
      resolve();
    }
  });
  server.on("exit", (code) => reject(new Error(`next start exited (${code})`)));
});

const manifest = JSON.parse(await readFile(join(root, "dist/manifest.json"), "utf8")) as { components: { slug: string }[] };
const slugs = manifest.components.map((c) => c.slug).filter((s) => !only || only.includes(s));

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/Los_Angeles", locale: "de-DE", reducedMotion: "reduce" });
const problems = new Map<string, Map<string, string[]>>();
const report = (slug: string, check: string, message: string) => {
  if (allow[slug]?.[check]) return;
  const bySlug = problems.get(slug) ?? new Map<string, string[]>();
  const list = bySlug.get(check) ?? [];
  if (!list.includes(message)) list.push(message);
  bySlug.set(check, list);
  problems.set(slug, bySlug);
};

/** A short, stable description of an element for the report. */
const describe = (page: Page, handle: import("playwright").ElementHandle) =>
  page.evaluate((el) => {
    const e = el as HTMLElement;
    const slot = e.closest("[data-slot]")?.getAttribute("data-slot");
    const name = (e.getAttribute("aria-label") ?? e.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
    return `<${e.tagName.toLowerCase()}${e.getAttribute("role") ? ` role=${e.getAttribute("role")}` : ""}${slot ? ` in ${slot}` : ""}> "${name}"`;
  }, handle);

async function checkPage(slug: string) {
  const page = await context.newPage();
  page.on("pageerror", (e) => report(slug, "errors", `uncaught: ${e.message.split("\n")[0]}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (/favicon|Failed to load resource/.test(text)) return;
    report(slug, "errors", `console: ${text.split("\n")[0]!.slice(0, 220)}`);
  });
  await page.goto(`http://localhost:${port}/c/${slug}`, { waitUntil: "networkidle" });
  // The page padding of a real layout: rings, ticks and negative margins may bleed a few pixels past a component.
  await page.addStyleTag({ content: "body{padding:16px}*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}" });
  await page.waitForTimeout(150);

  // a11y
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (ctx: unknown, opts: unknown) => Promise<{ violations: { id: string; impact: string; nodes: { target: string[] }[] }[] }> } }).axe;
    // Visually hidden text has no contrast to check.
    const result = await axe.run({ include: [document], exclude: [[".sr-only"]] }, {
      resultTypes: ["violations"],
      rules: { region: { enabled: false }, "landmark-one-main": { enabled: false }, "page-has-heading-one": { enabled: false }, "document-title": { enabled: false }, "html-has-lang": { enabled: false }, "label-content-name-mismatch": { enabled: false } },
    });
    return result.violations.filter((v) => v.impact === "critical" || v.impact === "serious").map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(", ")}${v.nodes.length > 2 ? ` +${v.nodes.length - 2}` : ""}`);
  });
  for (const v of violations) report(slug, "a11y", v);

  // overflow, left to right and right to left
  const overflow = () => page.evaluate(() => document.scrollingElement!.scrollWidth - document.scrollingElement!.clientWidth);
  const ltr = await overflow();
  if (ltr > 1) report(slug, "overflow", `scrolls sideways by ${ltr}px at 390px wide`);
  await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
  await page.waitForTimeout(100);
  const rtl = await overflow();
  if (rtl > 1 && ltr <= 1) report(slug, "overflow", `scrolls sideways by ${rtl}px right to left only`);
  await page.evaluate(() => document.documentElement.removeAttribute("dir"));

  // focus: each Tab stop must look different focused than not
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.mouse.click(1, 1);
  const seen = new Set<string>();
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press("Tab");
    const handle = await page.evaluateHandle(() => document.activeElement);
    const el = handle.asElement();
    if (!el) break;
    const key = await page.evaluate((e) => {
      if (e === document.body) return "";
      const all = [...document.querySelectorAll("*")];
      return String(all.indexOf(e as Element));
    }, el);
    if (!key || seen.has(key)) break;
    seen.add(key);
    // Editor surfaces show focus with the text cursor, which this check hides to compare screenshots.
    if (await el.evaluate((e) => (e as HTMLElement).isContentEditable)) continue;
    const box = await el.boundingBox();
    if (!box || box.width < 1 || box.height < 1) continue;
    await el.scrollIntoViewIfNeeded().catch(() => {});
    // The whole viewport: the ring may sit on a wrapper (an input group, a card behind a stretched link).
    const focused = await page.screenshot();
    await page.evaluate((e) => (e as HTMLElement).blur(), el);
    await page.waitForTimeout(30);
    const plain = await page.screenshot();
    if (focused.equals(plain)) {
      // Once more, focused straight from the keyboard modality, before calling it invisible.
      await page.evaluate((e) => (e as HTMLElement).focus({ focusVisible: true } as FocusOptions), el);
      await page.waitForTimeout(60);
      const again = await page.screenshot();
      await page.evaluate((e) => (e as HTMLElement).blur(), el);
      await page.waitForTimeout(60);
      if (again.equals(await page.screenshot())) report(slug, "focus", `no visible focus on ${await describe(page, el)}`);
    }
    await page.evaluate((e) => (e as HTMLElement).focus({ focusVisible: true } as FocusOptions), el);
  }

  // popups: open from the keyboard; menus, listboxes and dialogs close on Escape and return focus
  await page.reload({ waitUntil: "networkidle" });
  await page.addStyleTag({ content: "body{padding:16px}*,*::before,*::after{transition:none!important;animation:none!important}" });
  const triggers = await page.$$("[aria-haspopup]:not([aria-haspopup=false]):not([disabled]), [aria-expanded=false]:not([disabled])");
  for (const trigger of triggers.slice(0, 6)) {
    if (!(await trigger.isVisible())) continue;
    const label = await describe(page, trigger);
    const info = await trigger.evaluate((e) => ({ role: e.getAttribute("role"), tag: e.tagName, popup: e.getAttribute("aria-haspopup") }));
    await trigger.focus();
    const before = await page.evaluate(() => document.querySelectorAll("[role=menu],[role=listbox],[role=dialog],[role=alertdialog],[data-state=open]").length);
    await page.keyboard.press(info.role === "combobox" && info.tag === "INPUT" ? "ArrowDown" : "Enter");
    await page.waitForTimeout(250);
    const after = await trigger.evaluate((e) => ({
      // A trigger that swaps itself for what it reveals (a promo code link that becomes the field) counts as opened.
      replaced: !e.isConnected,
      expanded: e.getAttribute("aria-expanded"),
      opened: document.querySelectorAll("[role=menu],[role=listbox],[role=dialog],[role=alertdialog],[data-state=open]").length,
      surface: !!document.querySelector("[role=menu],[role=listbox],[role=dialog],[role=alertdialog]"),
    }));
    if (!page.url().endsWith(`/c/${slug}`)) {
      await page.goto(`http://localhost:${port}/c/${slug}`, { waitUntil: "networkidle" });
      break;
    }
    if (after.replaced) continue;
    if (after.expanded !== "true" && after.opened <= before && info.role === "combobox" && info.tag === "INPUT") {
      // An autocomplete may show nothing until there is something to match: type a letter and look again.
      await page.keyboard.type("a");
      await page.waitForTimeout(400);
      const typed = await trigger.evaluate((e) => e.getAttribute("aria-expanded") === "true" || !!document.querySelector("[role=listbox]"));
      await page.keyboard.press("Escape");
      if (typed) continue;
    }
    if (after.expanded !== "true" && after.opened <= before) {
      report(slug, "popups", `${label} does not open with ${info.role === "combobox" ? "ArrowDown" : "Enter"}`);
      continue;
    }
    if (info.popup && info.popup !== "false" && after.surface) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(250);
      // Focus can land on something with a tooltip: the first Escape closes the tooltip, as Radix layers do.
      if ((await trigger.getAttribute("aria-expanded").catch(() => null)) === "true") {
        await page.keyboard.press("Escape");
        await page.waitForTimeout(250);
      }
      const closed = await trigger.evaluate((e) => ({
        expanded: e.getAttribute("aria-expanded"),
        focusBack: e === document.activeElement || e.contains(document.activeElement),
        // Radix gives focus back to the trigger; a wrapper may hold it (date pickers)
        focusNear: !!document.activeElement && document.activeElement !== document.body,
      }));
      if (closed.expanded === "true") report(slug, "popups", `${label} does not close on Escape`);
      else if (!closed.focusBack && !closed.focusNear) report(slug, "popups", `${label}: focus lost to <body> after Escape`);
    } else {
      // a disclosure: close it again so the next trigger starts from the same page
      await trigger.focus().catch(() => {});
      await page.keyboard.press(info.role === "combobox" && info.tag === "INPUT" ? "Escape" : "Enter");
      await page.waitForTimeout(100);
    }
  }
  await page.close();
}

const started = Date.now();
const queue = [...slugs];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let slug = queue.shift(); slug; slug = queue.shift()) {
      await checkPage(slug).catch((e: Error) => report(slug!, "errors", `check crashed: ${e.message.split("\n")[0]}`));
    }
  }),
);
await browser.close();
server.kill();
if (!args.includes("--keep") && !args.includes("--skip-build")) await rm(out, { recursive: true, force: true });

const counts: Record<string, number> = {};
for (const [slug, checks] of [...problems].sort()) {
  for (const [check, messages] of checks) {
    counts[check] = (counts[check] ?? 0) + 1;
    for (const m of messages) console.error(`✗ ${slug} [${check}] ${m}`);
  }
}
const seconds = Math.round((Date.now() - started) / 1000);
console.log(`browser: ${slugs.length} components, ${problems.size} with problems ${JSON.stringify(counts)} (${seconds}s)`);
process.exitCode = problems.size ? 1 : 0;
