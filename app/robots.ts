import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

/**
 * Search and AI-answer crawlers, named explicitly so the site stays citable by
 * generative engines (GEO) even if the "*" rule is ever tightened. Every rule
 * allows everything: there's nothing private to hide, and /monetization is
 * kept out of results with a noindex tag, which crawlers have to be able to
 * fetch to see.
 */
const searchAndAiCrawlers = [
  // Classic search engines
  "Googlebot",
  "Bingbot",
  "Applebot",
  "DuckDuckBot",
  "YandexBot",
  "Baiduspider",
  "Yeti", // Naver
  // AI search and assistants
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Google-CloudVertexBot",
  "Applebot-Extended",
  "DuckAssistBot",
  "Amazonbot",
  "MistralAI-User",
  "YouBot",
  "cohere-ai",
  "meta-externalagent",
  "Meta-ExternalFetcher",
  "CCBot",
];

const robots = (): MetadataRoute.Robots => ({
  rules: [
    { userAgent: "*", allow: "/" },
    { userAgent: searchAndAiCrawlers, allow: "/" },
  ],
  sitemap: `${siteConfig.url}/sitemap.xml`,
});

export default robots;
