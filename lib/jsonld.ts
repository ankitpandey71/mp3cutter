import { absoluteUrl, ogImagePath, pageUrl, siteConfig } from "@/lib/site";
import type { Guide } from "@/lib/guides";
import { getToolByPath, groupOf, type Tool } from "@/lib/tools";

/**
 * schema.org structured data, as one linked @graph per page.
 *
 * Every node has a stable @id, so the page, the app it hosts, the site and
 * the organisation behind it are tied together the way Google's Knowledge
 * Graph and AI answer engines expect — instead of loose, duplicated blobs.
 * Only facts that are true are stated: there are no ratings or reviews here,
 * because invented ones are a manual-action risk.
 */

type JsonLdNode = Record<string, unknown>;

export interface JsonLdGraph {
  "@context": "https://schema.org";
  "@graph": JsonLdNode[];
}

const ids = {
  website: `${siteConfig.url}/#website`,
  organization: `${siteConfig.url}/#organization`,
  logo: `${siteConfig.url}/#logo`,
};

const webPageId = (path: string): string => `${pageUrl(path)}#webpage`;
const breadcrumbId = (path: string): string => `${pageUrl(path)}#breadcrumb`;
const appId = (path: string): string => `${pageUrl(path)}#app`;

export const websiteNode = (): JsonLdNode => ({
  "@type": "WebSite",
  "@id": ids.website,
  url: absoluteUrl("/"),
  name: siteConfig.name,
  // The former name, so search engines and AI answers connect old mentions to this site
  alternateName: ["MP3CutKaro", "SnipAudio"],
  description: siteConfig.description,
  inLanguage: siteConfig.language,
  publisher: { "@id": ids.organization },
});

export const organizationNode = (): JsonLdNode => ({
  "@type": "Organization",
  "@id": ids.organization,
  name: siteConfig.name,
  url: absoluteUrl("/"),
  // 512×512 PNG rendered by app/icon.tsx; Google wants at least 112×112
  logo: {
    "@type": "ImageObject",
    "@id": ids.logo,
    url: absoluteUrl("/icon"),
    contentUrl: absoluteUrl("/icon"),
    width: 512,
    height: 512,
    caption: siteConfig.name,
  },
  image: { "@id": ids.logo },
});

export interface Crumb {
  name: string;
  path: string;
}

export const breadcrumbNode = (path: string, crumbs: Crumb[]): JsonLdNode => ({
  "@type": "BreadcrumbList",
  "@id": breadcrumbId(path),
  itemListElement: crumbs.map((crumb, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: crumb.name,
    item: pageUrl(crumb.path),
  })),
});

export const webPageNode = ({
  path,
  name,
  description,
  type = "WebPage",
  hasBreadcrumb = true,
  mainEntity,
  language = siteConfig.language,
}: {
  path: string;
  name: string;
  description: string;
  type?: "WebPage" | "AboutPage" | "CollectionPage";
  hasBreadcrumb?: boolean;
  /** @id of the thing the page is about, e.g. the tool */
  mainEntity?: string;
  language?: string;
}): JsonLdNode => ({
  "@type": type,
  "@id": webPageId(path),
  url: pageUrl(path),
  name,
  description,
  inLanguage: language,
  isPartOf: { "@id": ids.website },
  publisher: { "@id": ids.organization },
  dateModified: siteConfig.updated,
  primaryImageOfPage: {
    "@type": "ImageObject",
    url: absoluteUrl(ogImagePath(path)),
    width: 1200,
    height: 630,
  },
  ...(hasBreadcrumb ? { breadcrumb: { "@id": breadcrumbId(path) } } : {}),
  ...(mainEntity ? { mainEntity: { "@id": mainEntity } } : {}),
});

const appName = (tool: Tool): string =>
  tool.path === "/" ? siteConfig.name : `${siteConfig.name} ${tool.name}`;

const languageOf = (tool: Tool): string => tool.language ?? siteConfig.language;

export const webApplicationNode = (tool: Tool): JsonLdNode => ({
  "@type": "WebApplication",
  "@id": appId(tool.path),
  name: appName(tool),
  // The other names people search for it by ("audio trimmer", "song cutter")
  ...(tool.aliases?.length ? { alternateName: tool.aliases } : {}),
  url: pageUrl(tool.path),
  description: tool.description,
  image: absoluteUrl(ogImagePath(tool.path)),
  applicationCategory: "MultimediaApplication",
  applicationSubCategory: "Audio editor",
  operatingSystem: "Windows, macOS, Linux, ChromeOS, Android, iOS",
  browserRequirements:
    "Requires JavaScript and the Web Audio API — any current version of Chrome, Edge, Firefox or Safari.",
  ...(tool.path === "/voice-recorder" ? { permissions: "microphone" } : {}),
  inLanguage: languageOf(tool),
  isAccessibleForFree: true,
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
    availability: "https://schema.org/OnlineOnly",
  },
  featureList: tool.features.map((f) => `${f.title}: ${f.body}`),
  keywords: tool.keywords.join(", "),
  publisher: { "@id": ids.organization },
  isPartOf: { "@id": ids.website },
  mainEntityOfPage: { "@id": webPageId(tool.path) },
});

/**
 * Google no longer shows HowTo rich results, but the steps are still read by
 * Bing and by AI answer engines when they explain "how do I…" questions.
 */
export const howToNode = (tool: Tool): JsonLdNode => ({
  "@type": "HowTo",
  "@id": `${pageUrl(tool.path)}#how-to`,
  name: tool.stepsTitle,
  description: tool.intro,
  inLanguage: languageOf(tool),
  estimatedCost: { "@type": "MonetaryAmount", currency: "USD", value: "0" },
  tool: [{ "@type": "HowToTool", name: "A web browser" }],
  step: tool.steps.map((step, i) => ({
    "@type": "HowToStep",
    position: i + 1,
    name: step.title,
    text: step.body,
    url: `${pageUrl(tool.path)}#how-to`,
  })),
});

export const faqNode = (tool: Tool): JsonLdNode => ({
  "@type": "FAQPage",
  "@id": `${pageUrl(tool.path)}#faq`,
  isPartOf: { "@id": webPageId(tool.path) },
  inLanguage: languageOf(tool),
  mainEntity: tool.faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer },
  })),
});

export const itemListNode = (path: string, name: string, items: Tool[]): JsonLdNode => ({
  "@type": "ItemList",
  "@id": `${pageUrl(path)}#list`,
  name,
  numberOfItems: items.length,
  itemListOrder: "https://schema.org/ItemListUnordered",
  itemListElement: items.map((tool, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: tool.name,
    url: pageUrl(tool.path),
  })),
});

const graph = (nodes: JsonLdNode[]): JsonLdGraph => ({ "@context": "https://schema.org", "@graph": nodes });

/**
 * Home › Audio tools › [parent tool ›] tool. The home page and its
 * translations are the top of the tree, so they get none.
 */
export const toolCrumbs = (tool: Tool): Crumb[] | null => {
  if (tool.path === "/" || groupOf(tool) === "translation") return null;
  const parent = tool.parent ? getToolByPath(tool.parent) : undefined;
  return [
    { name: "Home", path: "/" },
    { name: "Audio tools", path: "/tools" },
    ...(parent ? [{ name: parent.name, path: parent.path }] : []),
    { name: tool.name, path: tool.path },
  ];
};

/** Everything a tool page states about itself. */
export const toolPageJsonLd = (tool: Tool): JsonLdGraph => {
  const crumbs = toolCrumbs(tool);
  return graph([
    websiteNode(),
    organizationNode(),
    webPageNode({
      path: tool.path,
      name: tool.metaTitle,
      description: tool.description,
      hasBreadcrumb: crumbs !== null,
      mainEntity: appId(tool.path),
      language: languageOf(tool),
    }),
    ...(crumbs ? [breadcrumbNode(tool.path, crumbs)] : []),
    webApplicationNode(tool),
    howToNode(tool),
    faqNode(tool),
  ]);
};

/** Structured data for a plain content page (about, privacy, the tools directory). */
export const contentPageJsonLd = ({
  path,
  name,
  description,
  type = "WebPage",
  extra = [],
  crumb = name,
}: {
  path: string;
  name: string;
  description: string;
  type?: "WebPage" | "AboutPage" | "CollectionPage";
  extra?: JsonLdNode[];
  /** The page's name in the breadcrumb, when the title is too long for one */
  crumb?: string;
}): JsonLdGraph =>
  graph([
    websiteNode(),
    organizationNode(),
    webPageNode({ path, name, description, type }),
    breadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: crumb, path },
    ]),
    ...extra,
  ]);

/**
 * A guide: the page, Home › Guides › guide, the article itself (written and
 * published by the organisation, about the tools it links to) and its FAQ.
 */
export const guidePageJsonLd = (guide: Guide): JsonLdGraph =>
  graph([
    websiteNode(),
    organizationNode(),
    webPageNode({
      path: guide.path,
      name: guide.metaTitle,
      description: guide.description,
      mainEntity: `${pageUrl(guide.path)}#article`,
      language: guide.language,
    }),
    breadcrumbNode(guide.path, [
      { name: "Home", path: "/" },
      { name: "Guides", path: "/guides" },
      { name: guide.kicker, path: guide.path },
    ]),
    {
      "@type": "Article",
      "@id": `${pageUrl(guide.path)}#article`,
      headline: guide.title,
      description: guide.description,
      inLanguage: guide.language,
      datePublished: guide.published,
      dateModified: guide.updated,
      author: { "@id": ids.organization },
      publisher: { "@id": ids.organization },
      mainEntityOfPage: { "@id": webPageId(guide.path) },
      image: absoluteUrl(ogImagePath(guide.path)),
      about: guide.tools.filter((path) => getToolByPath(path)).map((path) => ({ "@id": appId(path) })),
    },
    {
      "@type": "FAQPage",
      "@id": `${pageUrl(guide.path)}#faq`,
      inLanguage: guide.language,
      mainEntity: guide.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ]);

/** Serialises for a <script> tag; escaping "<" keeps a stray "</script>" from ending it early. */
export const serializeJsonLd = (data: JsonLdGraph): string => JSON.stringify(data).replace(/</g, "\\u003c");
