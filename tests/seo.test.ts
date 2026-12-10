import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { contentPageJsonLd, itemListNode, serializeJsonLd, toolPageJsonLd } from "@/lib/jsonld";
import { buildLlmsFullTxt, buildLlmsTxt } from "@/lib/llms";
import { ogCards } from "@/lib/og";
import { ogImagePath, pageMetadata, pageUrl, siteConfig } from "@/lib/site";
import { conversionTools, getToolByPath, groupOf, hindiCutter, mainTools, mp3Cutter, tools } from "@/lib/tools";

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

  it("gives every other tool a Home › Audio tools › [parent ›] Tool breadcrumb", () => {
    for (const tool of tools.filter((t) => t.path !== "/" && groupOf(t) !== "translation")) {
      const crumbs = toolPageJsonLd(tool)["@graph"].find((n) => n["@type"] === "BreadcrumbList") as Node;
      const items = crumbs.itemListElement as { name: string; item: string; position: number }[];
      const parent = tool.parent ? getToolByPath(tool.parent) : undefined;
      expect(items.map((i) => i.name)).toEqual(["Home", "Audio tools", ...(parent ? [parent.name] : []), tool.name]);
      expect(items.map((i) => i.position)).toEqual(items.map((_, i) => i + 1));
      expect(items.at(-1)).toMatchObject({ item: pageUrl(tool.path) });
    }
  });

  it("keeps a translated page at the top of the tree, in its own language", () => {
    const graph = toolPageJsonLd(hindiCutter)["@graph"];
    expect(graph.map((n) => n["@type"])).not.toContain("BreadcrumbList");
    for (const node of graph.filter((n) => "inLanguage" in n && n["@type"] !== "WebSite")) {
      expect(node.inLanguage, String(node["@type"])).toBe("hi");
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

describe("search copy", () => {
  // What Google shows before truncating: ~60 characters of title, ~155–160 of description
  const fullTitle = (tool: (typeof tools)[number]) =>
    tool.path === "/" ? tool.metaTitle : `${tool.metaTitle} | ${siteConfig.name}`;

  it("keeps every title short enough to show in full", () => {
    for (const tool of tools) expect(fullTitle(tool).length, tool.name).toBeLessThanOrEqual(66);
  });

  it("keeps every description between a useful and a truncated length", () => {
    for (const tool of tools) {
      expect(tool.description.length, tool.name).toBeGreaterThanOrEqual(120);
      expect(tool.description.length, tool.name).toBeLessThanOrEqual(160);
    }
  });

  it("gives every page its own title and description", () => {
    expect(new Set(tools.map((t) => t.metaTitle)).size).toBe(tools.length);
    expect(new Set(tools.map((t) => t.description)).size).toBe(tools.length);
  });

  it("shares the home page's copy with the layout defaults it is served with", () => {
    expect(mp3Cutter.metaTitle).toBe(siteConfig.title);
    expect(mp3Cutter.description).toBe(siteConfig.description);
    expect(mp3Cutter.keywords).toEqual(siteConfig.keywords);
  });

  it("lists a focused, de-duplicated set of lowercase search phrases per tool", () => {
    for (const tool of tools) {
      expect(tool.keywords.length, tool.name).toBeGreaterThanOrEqual(8);
      expect(tool.keywords.length, tool.name).toBeLessThanOrEqual(15);
      expect(new Set(tool.keywords).size, tool.name).toBe(tool.keywords.length);
      for (const keyword of tool.keywords) expect(keyword, tool.name).toBe(keyword.toLowerCase().trim());
    }
  });

  it("puts the tool's main search phrase in its title", () => {
    for (const tool of tools) {
      const words = tool.keywords[0].split(" ");
      const title = tool.metaTitle.toLowerCase();
      for (const word of words) expect(title, `${tool.name}: "${tool.keywords[0]}"`).toContain(word);
    }
  });

  it("never repeats an FAQ question on the same page", () => {
    for (const tool of tools) {
      const questions = tool.faqs.map((f) => f.question);
      expect(new Set(questions).size, tool.name).toBe(questions.length);
    }
  });

  it("publishes each tool's other names as schema.org alternateName and in llms.txt", () => {
    const short = buildLlmsTxt();
    const full = buildLlmsFullTxt();
    for (const tool of tools.filter((t) => t.aliases?.length)) {
      const app = toolPageJsonLd(tool)["@graph"].find((n) => n["@type"] === "WebApplication") as Node;
      expect(app.alternateName, tool.name).toEqual(tool.aliases);
      const line = `Also known as: ${tool.aliases!.join(", ")}.`;
      expect(short, tool.name).toContain(line);
      expect(full, tool.name).toContain(line);
    }
  });
});

describe("format and language pages", () => {
  it("runs each conversion page on its parent tool's converter", () => {
    expect(conversionTools.length).toBeGreaterThan(0);
    for (const tool of conversionTools) {
      const parent = getToolByPath(tool.parent ?? "");
      expect(parent, tool.name).toBeDefined();
      expect(mainTools, tool.name).toContain(parent);
      expect(tool.effect, tool.name).toBe(parent!.effect);
      expect(tool.dropLabel, tool.name).toMatch(/^Drop your .+ here$/);
    }
  });

  it("never aims two pages at the same main search phrase", () => {
    for (const tool of tools) {
      for (const other of tools.filter((t) => t !== tool)) {
        expect(other.keywords, `${other.name} competes with ${tool.name}`).not.toContain(tool.keywords[0]);
      }
    }
  });

  it("links language versions both ways, each in the language it claims", () => {
    for (const tool of tools.filter((t) => t.languages)) {
      for (const [code, path] of Object.entries(tool.languages!)) {
        const version = getToolByPath(path);
        expect(version, `${tool.name} → ${code}`).toBeDefined();
        expect(version!.languages).toEqual(tool.languages);
        expect(version!.language ?? siteConfig.language).toBe(code);
      }
    }
  });

  it("adds an x-default to hreflang and lists every version in the sitemap", () => {
    const meta = pageMetadata({ title: "t", description: "d", path: "/hi", languages: { en: "/", hi: "/hi" } });
    expect(meta.alternates?.languages).toEqual({ en: "/", hi: "/hi", "x-default": "/" });

    const entries = sitemap();
    for (const path of ["/", "/hi"]) {
      const entry = entries.find((e) => e.url === pageUrl(path));
      expect(entry?.alternates?.languages, path).toEqual({
        en: pageUrl("/"),
        hi: pageUrl("/hi"),
        "x-default": pageUrl("/"),
      });
    }
  });

  it("files conversions and translations under their own llms.txt sections", () => {
    const txt = buildLlmsTxt();
    const section = (heading: string) => txt.split(`## ${heading}\n`)[1].split("\n## ")[0];
    for (const tool of conversionTools) expect(section("Format conversions")).toContain(`[${tool.name}](`);
    expect(section("Other languages")).toContain(`[${hindiCutter.name}](`);
    for (const tool of mainTools) expect(section("Tools")).toContain(`[${tool.name}](`);
  });
});
