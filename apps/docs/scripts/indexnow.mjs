/**
 * Sends the docs site's URLs to IndexNow (Bing, Yandex, Seznam, Naver…), so they recrawl changed pages.
 * The key is the file public/<key>.txt, served at https://kairos.miquelgomis.es/<key>.txt: it must be deployed first.
 *
 *   node apps/docs/scripts/indexnow.mjs            # every URL in the live sitemap.xml
 *   node apps/docs/scripts/indexnow.mjs <url> …    # only these URLs
 */
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const HOST = "kairos.miquelgomis.es";
const KEY_FILE = readdirSync(fileURLToPath(new URL("../public", import.meta.url))).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!KEY_FILE) throw new Error("No IndexNow key file (apps/docs/public/<32 hex>.txt)");
const KEY = KEY_FILE.replace(/\.txt$/, "");

const live = await fetch(`https://${HOST}/${KEY_FILE}`);
if (!live.ok || (await live.text()).trim() !== KEY) throw new Error(`The key file is not live at https://${HOST}/${KEY_FILE}: deploy first`);

const args = process.argv.slice(2);
const urls = args.length
  ? args
  : [...(await (await fetch(`https://${HOST}/sitemap.xml`)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
const list = [...new Set(urls)].filter((u) => new URL(u).host === HOST);
if (!list.length) throw new Error("No URLs to send");

// IndexNow takes up to 10,000 URLs per request.
for (let i = 0; i < list.length; i += 10_000) {
  const urlList = list.slice(i, i + 10_000);
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY_FILE}`, urlList }),
  });
  console.log(`IndexNow: ${urlList.length} URLs → HTTP ${res.status} ${await res.text()}`);
  if (!res.ok) process.exitCode = 1;
}
