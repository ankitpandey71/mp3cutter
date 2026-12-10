import type { ReactNode } from "react";
import Link from "next/link";
import AdSlot, { adsEnabled } from "@/components/ads/AdSlot";
import JsonLd from "@/components/seo/JsonLd";
import { guidesForTool } from "@/lib/guides";
import { toolPageJsonLd } from "@/lib/jsonld";
import { siteConfig } from "@/lib/site";
import { conversionTools, groupOf, mainTools, type Tool } from "@/lib/tools";

interface ToolPageShellProps {
  tool: Tool;
  children: ReactNode;
}

/** The shell's own words, for pages whose copy isn't in English */
const shellText: Record<string, { faq: string; moreTools: string; conversions: string; readIn: string; guides: string }> = {
  en: {
    faq: "Frequently asked questions",
    moreTools: "More free audio tools",
    guides: "Step-by-step guides",
    conversions: "Popular conversions",
    readIn: "Read in English",
  },
  hi: {
    faq: "अक्सर पूछे जाने वाले सवाल",
    moreTools: "और भी फ्री ऑडियो टूल",
    guides: "स्टेप-बाय-स्टेप गाइड",
    conversions: "लोकप्रिय कन्वर्ज़न",
    readIn: "हिंदी में पढ़ें",
  },
};

const textFor = (language: string) => shellText[language] ?? shellText.en;

/** Pages that get the "Popular conversions" links: the converters and their one-format pages */
const showsConversions = (tool: Tool): boolean =>
  groupOf(tool) === "conversion" || conversionTools.some((c) => c.parent === tool.path);

const ToolIcon = ({ path, className = "h-5 w-5" }: { path: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

const ToolPageShell = ({ tool, children }: ToolPageShellProps) => {
  const relatedTools = mainTools.filter((t) => t.path !== tool.path);
  const language = tool.language ?? siteConfig.language;
  const text = textFor(language);
  const otherLanguages = Object.entries(tool.languages ?? {}).filter(([code]) => code !== language);
  // English pages list every guide that uses the tool; other languages only their own
  const toolGuides = guidesForTool(tool.path).filter((g) => language !== "en" ? g.language === language : true);
  const conversions = showsConversions(tool) ? conversionTools.filter((t) => t.path !== tool.path) : [];

  return (
    <div className="flex flex-1 flex-col items-center gap-16 px-4 pt-14 pb-10 sm:px-6 sm:pt-20">
      <JsonLd data={toolPageJsonLd(tool)} />

      <div lang={language} className="animate-float-up max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-700 dark:text-violet-300">
          <span aria-hidden className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-500" />
          </span>
          {tool.badge}
        </span>
        {/* The kicker carries the search phrase ("Free Online MP3 Cutter") into the h1
            without changing the headline's look */}
        <h1 className="mt-6 text-4xl font-semibold tracking-tight text-zinc-900 sm:text-6xl dark:text-white">
          <span
            className={`mb-3 block text-sm font-semibold text-violet-700 sm:text-base dark:text-violet-300 ${
              // Letter-spacing breaks the headline bar that joins Devanagari letters,
              // and the h1's tight tracking squeezes out the word gaps at this size
              language === "en" ? "tracking-[0.18em] uppercase" : "tracking-normal"
            }`}
          >
            {tool.kicker ?? tool.name}
          </span>
          <span className="sr-only">: </span>
          {tool.heading.before} <span className="text-gradient">{tool.heading.highlight}</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
          {tool.intro}
        </p>
        {otherLanguages.length > 0 && (
          <p className="mt-4 text-sm">
            {otherLanguages.map(([code, path]) => (
              <Link
                key={code}
                href={path}
                hrefLang={code}
                lang={code}
                className="font-medium text-violet-700 underline-offset-4 hover:underline dark:text-violet-300"
              >
                {textFor(code).readIn} →
              </Link>
            ))}
          </p>
        )}
      </div>

      <div className="animate-float-up w-full [animation-delay:120ms]">{children}</div>

      <section lang={language} className="grid w-full max-w-5xl gap-4 sm:grid-cols-3">
        {tool.features.map((f) => (
          <div key={f.title} className="glass-card p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-violet-500/15 to-fuchsia-500/15 text-violet-600 ring-1 ring-violet-500/20 dark:text-violet-300">
              <ToolIcon path={f.icon} />
            </span>
            <p className="mt-4 font-semibold text-zinc-900 dark:text-white">{f.title}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{f.body}</p>
          </div>
        ))}
      </section>

      {adsEnabled && (
        <div className="w-full max-w-5xl">
          <AdSlot slot={`${tool.path === "/" ? "home" : tool.path.slice(1)}-footer`} />
        </div>
      )}

      <section id="how-to" lang={language} className="w-full max-w-5xl scroll-mt-24" aria-labelledby="how-to-heading">
        <h2 id="how-to-heading" className="text-center text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
          {tool.stepsTitle}
        </h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tool.steps.map((s, i) => (
            <li key={s.title} className="glass-card p-5">
              <span className="font-mono text-xs font-medium text-violet-600 dark:text-violet-400">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="mt-2 font-semibold text-zinc-900 dark:text-white">{s.title}</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="faq" lang={language} className="w-full max-w-3xl scroll-mt-24" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-center text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
          {text.faq}
        </h2>
        <div className="mt-8 flex flex-col gap-3">
          {tool.faqs.map((faq) => (
            <details key={faq.question} className="glass-card group rounded-2xl! px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-zinc-900 dark:text-white [&::-webkit-details-marker]:hidden">
                <h3>{faq.question}</h3>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-4 w-4 shrink-0 text-zinc-400 transition group-open:rotate-45">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {toolGuides.length > 0 && (
        <section className="w-full max-w-3xl" aria-labelledby="guides-heading">
          <h2 id="guides-heading" lang={language} className="text-center text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            {text.guides}
          </h2>
          <ul className="mt-6 space-y-3">
            {toolGuides.map((g) => (
              <li key={g.path}>
                <Link href={g.path} lang={g.language} className="glass-card block p-5 transition hover:ring-1 hover:ring-violet-500/30">
                  <span className="font-semibold text-zinc-900 dark:text-white">{g.title}</span>
                  <span className="mt-1 block text-sm text-zinc-500 dark:text-zinc-400">{g.answer}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {conversions.length > 0 && (
        <section className="w-full max-w-5xl" aria-labelledby="conversions-heading">
          <h2 id="conversions-heading" className="text-center text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            {text.conversions}
          </h2>
          <ul className="mt-6 flex flex-wrap justify-center gap-2">
            {conversions.map((t) => (
              <li key={t.path}>
                <Link
                  href={t.path}
                  className="inline-flex items-center rounded-full border border-violet-500/20 bg-violet-500/10 px-4 py-2 text-sm font-medium text-violet-700 transition hover:border-violet-500/40 hover:bg-violet-500/15 dark:text-violet-300"
                >
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="w-full max-w-5xl" aria-labelledby="more-tools-heading">
        <h2 id="more-tools-heading" lang={language} className="text-center text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
          {text.moreTools}
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {relatedTools.map((t) => (
            <ToolCard key={t.path} tool={t} />
          ))}
        </div>
      </section>
    </div>
  );
};

export const ToolCard = ({ tool }: { tool: Tool }) => (
  <Link
    href={tool.path}
    className="glass-card group flex items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:ring-1 hover:ring-violet-500/30"
  >
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-violet-500 to-fuchsia-600 text-white shadow-lg shadow-violet-600/25">
      <ToolIcon path={tool.icon} />
    </span>
    <span className="min-w-0">
      <span className="flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-white">
        {tool.name}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-4 w-4 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-violet-500">
          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
        </svg>
      </span>
      <span className="mt-1 block text-sm text-zinc-600 dark:text-zinc-400">{tool.tagline}</span>
    </span>
  </Link>
);

export default ToolPageShell;
