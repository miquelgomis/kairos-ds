/**
 * Opens the playground of each component on a running docs server, tries every option of every control, and checks
 * that nothing logs an error and that the page link reopens the same setup.
 *
 *   node apps/docs/scripts/check-playground.cjs [--base=http://localhost:3000] [--shots=dir] slug…
 *
 * Exits 1 when any component has a problem. Needs playwright (installed in packages/ui).
 */
const path = require("node:path");
const fs = require("node:fs");
const { chromium } = require(require.resolve("playwright", { paths: [path.join(__dirname, "../../../packages/ui")] }));

const args = process.argv.slice(2);
const base = (args.find((a) => a.startsWith("--base=")) ?? "--base=http://localhost:3000").slice(7);
const shots = args.find((a) => a.startsWith("--shots="))?.slice(8);
const slugs = args.filter((a) => !a.startsWith("--"));
if (shots) fs.mkdirSync(shots, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  let failed = 0;
  for (const slug of slugs) {
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message.slice(0, 300)}`));
    const problems = [];
    try {
      await page.goto(`${base}/docs/components/${slug}`, { waitUntil: "networkidle", timeout: 180_000 });
      const open = page.getByRole("button", { name: "Open playground" });
      if (!(await open.count())) throw new Error("no Open playground button");
      await open.click();
      const panel = page.getByRole("complementary", { name: "Props" });
      await panel.waitFor();
      for (const s of await panel.getByRole("switch").all()) {
        await s.click();
        await page.waitForTimeout(60);
        await s.click();
      }
      const combos = await panel.getByRole("combobox").count();
      for (let i = 0; i < combos; i++) {
        await panel.getByRole("combobox").nth(i).click();
        const n = await page.getByRole("option").count();
        await page.keyboard.press("Escape");
        for (let j = 0; j < n; j++) {
          await panel.getByRole("combobox").nth(i).click();
          await page.getByRole("option").nth(j).click();
          await page.waitForTimeout(40);
        }
      }
      for (const bg of ["Light", "Dark", "Transparent"]) await page.getByRole("radio", { name: bg }).first().click();
      // Every switch on at once: the "everything" case.
      for (const s of await panel.getByRole("switch").all()) if ((await s.getAttribute("aria-checked")) !== "true") await s.click();
      await page.waitForTimeout(250);
      if (shots) await page.screenshot({ path: path.join(shots, `${slug}.png`) });
      const code = await page.locator("aside pre").innerText();
      const again = await ctx.newPage();
      await again.goto(page.url(), { waitUntil: "networkidle" });
      if ((await again.getByRole("dialog").count()) !== 1) problems.push("link does not reopen the playground");
      else if ((await again.locator("aside pre").innerText()) !== code) problems.push("link reopens with different code");
      await again.close();
    } catch (e) {
      problems.push(String(e.message ?? e).split("\n")[0]);
    }
    if (errors.length) problems.push(`${errors.length} console errors: ${errors.slice(0, 3).join(" | ")}`);
    if (problems.length) failed++;
    console.log(problems.length ? `✗ ${slug}: ${problems.join("; ")}` : `✓ ${slug}`);
    await page.close();
  }
  await browser.close();
  console.log(`${slugs.length} playgrounds, ${failed} with problems`);
  process.exit(failed ? 1 : 0);
})();
