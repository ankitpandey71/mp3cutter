import type { Metadata } from "next";

const resolveSiteUrl = (): string => {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3000";
};

export const siteConfig = {
  name: "SnipAudio",
  url: resolveSiteUrl().replace(/\/$/, ""),
  title: "SnipAudio — Free Online MP3 Cutter & Audio Trimmer (No Upload)",
  description:
    "Cut and trim MP3, WAV, OGG, M4A, AAC and FLAC free in your browser. No uploads, no signup, no watermark — add fade in/out and export as MP3 or WAV.",
  keywords: [
    "mp3 cutter",
    "online mp3 cutter",
    "audio cutter",
    "audio trimmer",
    "trim mp3",
    "cut mp3 online",
    "ringtone maker",
    "wav cutter",
    "free audio editor",
    "cut audio without upload",
  ],
  locale: "en_US",
  language: "en",
  /**
   * When the page content last changed meaningfully. Feeds the sitemap's
   * <lastmod> and the schema.org dateModified — bump it with real content
   * changes only: search engines learn to ignore a date that changes on every
   * deploy.
   */
  updated: "2026-12-10",
};

/** Absolute URL for a site path, e.g. "/pitch-shifter" → "https://…/pitch-shifter". */
export const absoluteUrl = (path: string): string =>
  path === "/" ? `${siteConfig.url}/` : `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;

/** Canonical page URL, without the trailing slash on the home page that sitemaps and links use. */
export const pageUrl = (path: string): string =>
  path === "/" ? siteConfig.url : absoluteUrl(path);

const env = (name: string): string | undefined => {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
};

/**
 * Ownership tags for each search engine's webmaster console. Google's is
 * already verified; the rest switch on once their env var is set:
 * Bing Webmaster Tools (which also feeds DuckDuckGo, Yahoo, Ecosia and
 * ChatGPT search), Yandex, Baidu and Naver.
 */
export const siteVerification = (): Metadata["verification"] => {
  const other: Record<string, string> = {};
  const bing = env("NEXT_PUBLIC_BING_SITE_VERIFICATION");
  const baidu = env("NEXT_PUBLIC_BAIDU_SITE_VERIFICATION");
  const naver = env("NEXT_PUBLIC_NAVER_SITE_VERIFICATION");
  if (bing) other["msvalidate.01"] = bing;
  if (baidu) other["baidu-site-verification"] = baidu;
  if (naver) other["naver-site-verification"] = naver;
  return {
    google: env("NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION") ?? "Wq-5QsEna1XxZSwfjETzVkEiCgRYBynck1HNpthm_jA",
    yandex: env("NEXT_PUBLIC_YANDEX_VERIFICATION"),
    ...(Object.keys(other).length > 0 ? { other } : {}),
  };
};

/** The social-card image for a page: /og/<slug>.png, or the home card for "/". */
export const ogImagePath = (path: string): string =>
  path === "/" ? "/opengraph-image" : `/og${path}.png`;

// Child segments replace (not merge) openGraph/twitter, so each page rebuilds them in full
export const pageMetadata = ({
  title,
  description,
  path,
  keywords,
  image = ogImagePath(path),
  imageAlt,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  /** Social-card image; defaults to the page's own card */
  image?: string;
  imageAlt?: string;
}): Metadata => {
  const fullTitle = `${title} | ${siteConfig.name}`;
  const alt = imageAlt ?? fullTitle;
  return {
    title,
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      title: fullTitle,
      description,
      url: path,
      locale: siteConfig.locale,
      images: [{ url: image, width: 1200, height: 630, alt, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [{ url: image, alt }],
    },
  };
};
