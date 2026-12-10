import { ogCards, renderOgImage } from "@/lib/og";

/**
 * Per-page social cards at /og/<page>.png, rendered once at build time.
 * Linked from each page's og:image / twitter:image by lib/site's pageMetadata.
 */

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => ogCards.map((card) => ({ slug: `${card.slug}.png` }));

export const GET = async (_request: Request, { params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;
  const card = ogCards.find((c) => `${c.slug}.png` === slug);
  if (!card) return new Response("Not found", { status: 404 });
  const image = renderOgImage(card);
  image.headers.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
  return image;
};
