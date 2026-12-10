import JsonLd from "@/components/seo/JsonLd";
import { ToolCard } from "@/components/tools/ToolPageShell";
import { contentPageJsonLd, itemListNode } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/site";
import { conversionTools, mainTools } from "@/lib/tools";

// Targets the "suite" searches: "audio editor online free no sign up", "mp3 editor online", "edit mp3 online"
const title = "Free Online Audio Editor & MP3 Tools — No Sign-up";
const description =
  "Edit MP3s online with free tools: cut, join, convert, change speed or pitch, boost volume, remove silence, reverse and record audio — nothing is uploaded.";
const keywords = [
  "audio editor online free",
  "audio editor online free no sign up",
  "mp3 editor online",
  "edit mp3 online",
  "online audio tools",
  "free audio editor",
  "mp3 cutter and joiner",
  "audio editor no download",
];

export const metadata = pageMetadata({ title, description, path: "/tools", keywords });

const ToolsPage = () => {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 pt-14 pb-10 sm:px-6 sm:pt-20">
      <JsonLd
        data={contentPageJsonLd({
          path: "/tools",
          name: title,
          description,
          type: "CollectionPage",
          // Matches the middle crumb of every tool page: Home › Audio tools › …
          crumb: "Audio tools",
          extra: [itemListNode("/tools", "MP3 Cut Karo audio tools", [...mainTools, ...conversionTools])],
        })}
      />
      <div className="text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl dark:text-white">
          <span className="mb-3 block text-sm font-semibold tracking-[0.18em] text-violet-700 uppercase sm:text-base dark:text-violet-300">
            Free Online Audio Editor
          </span>
          <span className="sr-only">: </span>
          Every audio tool you need, <span className="text-gradient">free</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-zinc-600 dark:text-zinc-400">
          All tools run locally in your browser — no uploads, no signup, no watermark.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {mainTools.map((tool) => (
          <ToolCard key={tool.path} tool={tool} />
        ))}
      </div>
      <section aria-labelledby="conversions-heading">
        <h2 id="conversions-heading" className="text-center text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
          Popular conversions
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {conversionTools.map((tool) => (
            <ToolCard key={tool.path} tool={tool} />
          ))}
        </div>
      </section>
    </div>
  );
};

export default ToolsPage;
