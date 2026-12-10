import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import { guides } from "@/lib/guides";
import { contentPageJsonLd } from "@/lib/jsonld";
import { pageMetadata, pageUrl } from "@/lib/site";

const description =
  "Step-by-step audio guides: set any song as your iPhone or Android ringtone, cut and join songs, and convert audio — free, with tools that never upload your files.";

export const metadata = pageMetadata({ title: "Audio How-To Guides", description, path: "/guides" });

const GuidesPage = () => (
  <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-14 sm:px-6">
    <JsonLd
      data={contentPageJsonLd({
        path: "/guides",
        name: "Audio how-to guides",
        description,
        type: "CollectionPage",
        crumb: "Guides",
        extra: [
          {
            "@type": "ItemList",
            "@id": `${pageUrl("/guides")}#list`,
            name: "Audio how-to guides",
            numberOfItems: guides.length,
            itemListElement: guides.map((guide, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: guide.title,
              url: pageUrl(guide.path),
            })),
          },
        ],
      })}
    />
    <header>
      <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 dark:text-white">Audio how-to guides</h1>
      <p className="mt-3 leading-relaxed text-zinc-600 dark:text-zinc-300">{description}</p>
    </header>
    <ul className="space-y-4">
      {guides.map((guide) => (
        <li key={guide.path}>
          <Link href={guide.path} lang={guide.language} className="glass-card block p-6 transition hover:-translate-y-0.5 hover:ring-1 hover:ring-violet-500/30">
            <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">{guide.kicker}</span>
            <span className="mt-1 block text-lg font-semibold text-zinc-900 dark:text-white">{guide.title}</span>
            <span className="mt-2 block text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{guide.answer}</span>
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

export default GuidesPage;
