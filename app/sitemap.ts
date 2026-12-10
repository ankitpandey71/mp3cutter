import type { MetadataRoute } from "next";
import { absoluteUrl, hreflang, ogImagePath, pageUrl, siteConfig } from "@/lib/site";
import { guides } from "@/lib/guides";
import { groupOf, tools, type Tool } from "@/lib/tools";

/**
 * lastModified comes from siteConfig.updated rather than the build time: a
 * date that changes on every deploy, whatever changed, teaches crawlers to
 * ignore it. Each entry also lists its social card, so the images can show up
 * in image search.
 */
const entry = (
  path: string,
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>,
  priority: number,
  languages?: Record<string, string>
): MetadataRoute.Sitemap[number] => ({
  url: pageUrl(path),
  lastModified: siteConfig.updated,
  changeFrequency,
  priority,
  images: [absoluteUrl(ogImagePath(path))],
  // Every language version lists all of them, itself included, as Google asks
  ...(languages
    ? {
        alternates: {
          languages: Object.fromEntries(Object.entries(hreflang(languages)).map(([code, p]) => [code, pageUrl(p)])),
        },
      }
    : {}),
});

const priorityOf = (tool: Tool): number => (tool.path === "/" ? 1 : groupOf(tool) === "tool" ? 0.9 : 0.8);

const sitemap = (): MetadataRoute.Sitemap => [
  ...tools.map((tool) => entry(tool.path, "weekly", priorityOf(tool), tool.languages)),
  entry("/tools", "weekly", 0.7),
  entry("/guides", "weekly", 0.6),
  ...guides.map((guide) => entry(guide.path, "monthly", 0.6)),
  entry("/about", "monthly", 0.5),
  entry("/privacy", "yearly", 0.3),
];

export default sitemap;
