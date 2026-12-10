import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { contentPageJsonLd, itemListNode, serializeJsonLd, toolPageJsonLd } from "@/lib/jsonld";
import { ogCards } from "@/lib/og";
import { ogImagePath, pageMetadata, pageUrl, siteConfig } from "@/lib/site";
import { mp3Cutter, tools } from "@/lib/tools";

type Node = Record<string, unknown>;

const typesOf = (graph: { "@graph": Node[] }) => graph["@graph"].map((node) => node["@type"]);

describe("tool page structured data", () => {
  it("describes the home page as the site's main app, without a breadcrumb", () => {
    const types = typesOf(toolPageJsonLd(mp3Cutter));
    expect(types).toEqual(
      expect.arrayContaining(["WebSite", "Organization", "WebPage", "WebApplication", "HowTo", "FAQPage"])
    );
    expect(types).not.toContain("BreadcrumbList");
  });

  it("gives every other tool a Home › Audio tools › Tool breadcrumb", () => {
    for (const tool of tools.filter((t) => t.path !== "/")) {
      const crumbs = toolPageJsonLd(tool)["@graph"].find((n) => n["@type"] === "BreadcrumbList") as Node;
      const items = crumbs.itemListElement as { name: string; item: string; position: number }[];
      expect(items.map((i) => i.position)).toEqual([1, 2, 3]);
      expect(items[2]).toMatchObject({ name: tool.name, item: pageUrl(tool.path) });
    }
  });

  it("uses unique @ids that the other nodes actually point at", () => {
    for (const tool of tools) {
      const graph = toolPageJsonLd(tool)["@graph"];
      const ids = graph.map((n) => n["@id"]).filter(Boolean) as string[];
      expect(new Set(ids).size, tool.name).toBe(ids.length);

      const app = graph.find((n) => n["@type"] === "WebApplication") as Node;
      expect(ids).toContain((app.mainEntityOfPage as Node)["@id"]);
      expect(ids).toContain((app.publisher as Node)["@id"]);
      expect(app.offers).toMatchObject({ price: "0" });
      // No invented social proof
      expect(app).not.toHaveProperty("aggregateRating");
      expect(app).not.toHaveProperty("review");
    }
  });

  it("mirrors the visible FAQs and steps exactly", () => {
    for (const tool of tools) {
      const graph = toolPageJsonLd(tool)["@graph"];
      const faq = graph.find((n) => n["@type"] === "FAQPage") as Node;
      const questions = (faq.mainEntity as Node[]).map((q) => q.name);
      expect(questions).toEqual(tool.faqs.map((f) => f.question));

      const howTo = graph.find((n) => n["@type"] === "HowTo") as Node;
      expect((howTo.step as Node[]).map((s) => s.name)).toEqual(tool.steps.map((s) => s.title));
    }
  });

  it("escapes markup so the JSON can't close its script tag", () => {
    const data = contentPageJsonLd({ path: "/about", name: "</script><b>", description: "x" });
    expect(serializeJsonLd(data)).not.toContain("</script>");
    expect(JSON.parse(serializeJsonLd(data))).toEqual(data);
  });

  it("lists every tool on the directory page", () => {
    const list = itemListNode("/tools", "Tools", tools);
    expect(list.numberOfItems).toBe(tools.length);
  });
});

describe("sitemap", () => {
  const entries = sitemap();

  it("covers every tool and content page exactly once, with absolute URLs", () => {
    const urls = entries.map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const tool of tools) expect(urls).toContain(pageUrl(tool.path));
    for (const path of ["/tools", "/about", "/privacy"]) expect(urls).toContain(pageUrl(path));
    for (const url of urls) expect(url.startsWith(siteConfig.url)).toBe(true);
  });

  it("leaves out hidden pages", () => {
    expect(entries.map((e) => e.url)).not.toContain(pageUrl("/monetization"));
  });

  it("uses a stable content date instead of the build time", () => {
    for (const entry of entries) expect(entry.lastModified).toBe(siteConfig.updated);
  });

  it("lists each page's social card as its image", () => {
    for (const entry of entries) expect(entry.images?.[0]).toMatch(/^https?:\/\/.+\/(og\/.+\.png|opengraph-image)$/);
  });
});

describe("robots.txt", () => {
  const rules = robots();

  it("points crawlers at the sitemap and blocks nothing", () => {
    expect(rules.sitemap).toBe(`${siteConfig.url}/sitemap.xml`);
    const list = Array.isArray(rules.rules) ? rules.rules : [rules.rules];
    for (const rule of list) {
      expect(rule.allow).toBe("/");
      expect(rule).not.toHaveProperty("disallow");
    }
  });

  it("names the major AI answer engines explicitly", () => {
    const list = Array.isArray(rules.rules) ? rules.rules : [rules.rules];
    const agents = list.flatMap((r) => (Array.isArray(r.userAgent) ? r.userAgent : [r.userAgent]));
    for (const bot of ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "Bingbot"]) {
      expect(agents).toContain(bot);
    }
  });

  it("drops the non-standard host directive", () => {
    expect(rules).not.toHaveProperty("host");
  });
});

describe("social cards", () => {
  it("has a card for every page that links one", () => {
    const slugs = new Set(ogCards.map((c) => c.slug));
    expect(slugs.size).toBe(ogCards.length);
    for (const tool of tools.filter((t) => t.path !== "/")) expect(slugs.has(tool.path.slice(1))).toBe(true);
    for (const slug of ["tools", "about", "privacy"]) expect(slugs.has(slug)).toBe(true);
  });

  it("wires each page's metadata to its own card", () => {
    const meta = pageMetadata({ title: "Pitch Shifter", description: "d", path: "/pitch-shifter" });
    const images = meta.openGraph?.images as { url: string }[];
    expect(images[0].url).toBe("/og/pitch-shifter.png");
    expect(ogImagePath("/")).toBe("/opengraph-image");
    expect(meta.alternates?.canonical).toBe("/pitch-shifter");
  });
});
