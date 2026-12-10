import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { guides, guidesForTool } from "@/lib/guides";
import { guidePageJsonLd } from "@/lib/jsonld";
import { buildLlmsTxt } from "@/lib/llms";
import { ogCards } from "@/lib/og";
import { ogImagePath, pageUrl } from "@/lib/site";
import { getToolByPath, tools } from "@/lib/tools";

describe("guides", () => {
  it("have unique slugs under /guides", () => {
    expect(new Set(guides.map((g) => g.slug)).size).toBe(guides.length);
    for (const g of guides) expect(g.path).toBe(`/guides/${g.slug}`);
  });

  it("only link to tools that exist", () => {
    for (const g of guides) for (const path of g.tools) expect(getToolByPath(path), `${g.slug} → ${path}`).toBeDefined();
  });

  it("fit search-result limits", () => {
    for (const g of guides) {
      expect(`${g.metaTitle} | MP3 Cut Karo`.length, g.slug).toBeLessThanOrEqual(75);
      expect(g.description.length, g.slug).toBeLessThanOrEqual(170);
      expect(g.faqs.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("don't target a keyword a tool page already leads with", () => {
    const toolTitles = tools.map((t) => t.metaTitle.toLowerCase());
    for (const g of guides) {
      const lead = g.keywords[0].toLowerCase();
      expect(toolTitles.some((title) => title.includes(lead)), `${g.slug}: "${lead}"`).toBe(false);
    }
  });

  it("are in the sitemap, llms.txt and have a social card", () => {
    const urls = sitemap().map((e) => e.url);
    const llms = buildLlmsTxt();
    for (const g of guides) {
      expect(urls).toContain(pageUrl(g.path));
      expect(llms).toContain(g.path);
      const card = ogImagePath(g.path).replace(/^\/og\//, "").replace(/\.png$/, "");
      expect(ogCards.map((c) => c.slug)).toContain(card);
    }
    expect(urls).toContain(pageUrl("/guides"));
  });

  it("describe themselves as an Article with a three-level breadcrumb", () => {
    const graph = guidePageJsonLd(guides[0])["@graph"];
    const article = graph.find((n) => n["@type"] === "Article");
    expect(article?.headline).toBe(guides[0].title);
    const crumbs = graph.find((n) => n["@type"] === "BreadcrumbList")?.itemListElement as unknown[];
    expect(crumbs).toHaveLength(3);
  });

  it("are linked back from the ringtone maker", () => {
    expect(guidesForTool("/ringtone-maker").length).toBe(guides.length);
  });
});
