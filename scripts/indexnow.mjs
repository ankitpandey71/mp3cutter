#!/usr/bin/env node
/**
 * Tells IndexNow-enabled search engines (Bing — which also feeds DuckDuckGo,
 * Yahoo, Ecosia and ChatGPT search — plus Yandex, Seznam and Naver) that the
 * site's pages changed, so they recrawl in minutes instead of weeks.
 *
 * Run it after a deploy that changes page content:
 *
 *   npm run indexnow                      # every URL in the live sitemap
 *   npm run indexnow -- /pitch-shifter    # just these paths
 *
 * The key file public/<KEY>.txt must be live on the site first, which is how
 * the engines verify the request comes from the site owner.
 */

const KEY = "e597dbf694dbe095730c52b9577cc036";
// Set NEXT_PUBLIC_SITE_URL to https://mp3cutkaro.com once that domain is live
const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://snipaudio.vercel.app").replace(/\/$/, "");
const ENDPOINT = "https://api.indexnow.org/indexnow";

const fail = (message) => {
  console.error(`indexnow: ${message}`);
  process.exit(1);
};

const urlsFromSitemap = async () => {
  const response = await fetch(`${SITE}/sitemap.xml`);
  if (!response.ok) fail(`couldn't fetch ${SITE}/sitemap.xml (HTTP ${response.status})`);
  const xml = await response.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
};

const main = async () => {
  const keyCheck = await fetch(`${SITE}/${KEY}.txt`);
  if (!keyCheck.ok || (await keyCheck.text()).trim() !== KEY) {
    fail(`the key file ${SITE}/${KEY}.txt isn't live yet — deploy first, then run this again.`);
  }

  const paths = process.argv.slice(2);
  const urlList = paths.length > 0 ? paths.map((p) => new URL(p, `${SITE}/`).toString()) : await urlsFromSitemap();
  if (urlList.length === 0) fail("no URLs to submit.");

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE).host,
      key: KEY,
      keyLocation: `${SITE}/${KEY}.txt`,
      urlList,
    }),
  });

  // 200 = accepted, 202 = accepted, key validation pending
  if (response.status === 200 || response.status === 202) {
    console.log(`indexnow: submitted ${urlList.length} URL(s) (HTTP ${response.status}).`);
    return;
  }
  fail(`rejected with HTTP ${response.status}: ${await response.text()}`);
};

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
