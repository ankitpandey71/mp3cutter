import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

// AI search / answer-engine crawlers, listed explicitly so the site stays
// citable by generative engines (GEO) even if the "*" rule is tightened later.
const aiCrawlers = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "DuckAssistBot",
  "meta-externalagent",
  "CCBot",
];

const robots = (): MetadataRoute.Robots => ({
  rules: [
    // /monetization is hidden via a noindex tag, which crawlers must be able to fetch
    { userAgent: "*", allow: "/" },
    { userAgent: aiCrawlers, allow: "/" },
  ],
  sitemap: `${siteConfig.url}/sitemap.xml`,
  host: siteConfig.url,
});

export default robots;
