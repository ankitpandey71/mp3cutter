import type { MetadataRoute } from "next";
import { absoluteUrl, ogImagePath, pageUrl, siteConfig } from "@/lib/site";
import { tools } from "@/lib/tools";

/**
 * lastModified comes from siteConfig.updated rather than the build time: a
 * date that changes on every deploy, whatever changed, teaches crawlers to
 * ignore it. Each entry also lists its social card, so the images can show up
 * in image search.
 */
const entry = (
  path: string,
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>,
  priority: number
): MetadataRoute.Sitemap[number] => ({
  url: pageUrl(path),
  lastModified: siteConfig.updated,
  changeFrequency,
  priority,
  images: [absoluteUrl(ogImagePath(path))],
});

const sitemap = (): MetadataRoute.Sitemap => [
  ...tools.map((tool) => entry(tool.path, "weekly", tool.path === "/" ? 1 : 0.9)),
  entry("/tools", "weekly", 0.7),
  entry("/about", "monthly", 0.5),
  entry("/privacy", "yearly", 0.3),
];

export default sitemap;
