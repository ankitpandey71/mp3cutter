import Link from "next/link";
import { notFound } from "next/navigation";
import { ToolCard } from "@/components/tools/ToolPageShell";
import JsonLd from "@/components/seo/JsonLd";
import { getGuideBySlug, guides } from "@/lib/guides";
import { guidePageJsonLd } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/site";
import { getToolByPath, type Tool } from "@/lib/tools";

export const dynamicParams = false;

export const generateStaticParams = () => guides.map((guide) => ({ slug: guide.slug }));

interface Props {
  params: Promise<{ slug: string }>;
}

const TEXT = {
  en: { answer: "Short answer", open: "Open", faq: "Questions", tools: "Tools used in this guide", all: "All guides", updated: "Updated" },
  hi: { answer: "छोटा जवाब", open: "खोलें", faq: "सवाल-जवाब", tools: "इस गाइड में इस्तेमाल टूल", all: "सभी गाइड", updated: "अपडेट" },
};

export const generateMetadata = async ({ params }: Props) => {
  const guide = getGuideBySlug((await params).slug);
  if (!guide) return {};
  return pageMetadata({
    title: guide.metaTitle,
    description: guide.description,
    path: guide.path,
    keywords: guide.keywords,
    locale: guide.language === "hi" ? "hi_IN" : undefined,
  });
};

const GuidePage = async ({ params }: Props) => {
  const guide = getGuideBySlug((await params).slug);
  if (!guide) notFound();
  const text = TEXT[guide.language];
  const tools = guide.tools.map(getToolByPath).filter((tool): tool is Tool => Boolean(tool));
  const main = tools[0];

  return (
    <article lang={guide.language} className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-14 leading-relaxed sm:px-6">
      <JsonLd data={guidePageJsonLd(guide)} />
      <nav aria-label="Breadcrumb" className="text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/guides" className="hover:text-violet-600 dark:hover:text-violet-400">
          ← {text.all}
        </Link>
      </nav>

      <header>
        <p className="text-sm font-semibold text-violet-600 dark:text-violet-400">{guide.kicker}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl dark:text-white">{guide.title}</h1>
        <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
          {text.updated}: <time dateTime={guide.updated}>{guide.updated}</time>
        </p>
      </header>

      <section aria-labelledby="answer-heading" className="glass-card border-l-4 border-violet-500 p-6">
        <h2 id="answer-heading" className="text-sm font-semibold text-zinc-900 dark:text-white">
          {text.answer}
        </h2>
        <p className="mt-2 text-zinc-700 dark:text-zinc-200">{guide.answer}</p>
        {main && (
          <Link href={main.path} className="btn-primary mt-4 px-5 py-2.5 text-sm">
            {guide.language === "hi" ? `${main.name} ${text.open}` : `${text.open} ${main.name}`} →
          </Link>
        )}
      </section>

      {guide.sections.map((section) => (
        <section key={section.heading}>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">{section.heading}</h2>
          {section.steps && (
            <ol className="mt-4 list-decimal space-y-2 pl-6 text-zinc-700 dark:text-zinc-300">
              {section.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph} className="mt-4 text-zinc-600 dark:text-zinc-300">
              {paragraph}
            </p>
          ))}
          {section.tip && (
            <p className="mt-4 rounded-xl bg-violet-500/10 px-4 py-3 text-sm text-violet-800 dark:text-violet-200">{section.tip}</p>
          )}
        </section>
      ))}

      <section aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
          {text.faq}
        </h2>
        <div className="mt-4 space-y-3">
          {guide.faqs.map((faq) => (
            <details key={faq.question} className="glass-card group rounded-2xl! px-5 py-4">
              <summary className="cursor-pointer list-none font-medium text-zinc-900 dark:text-white [&::-webkit-details-marker]:hidden">
                {faq.question}
              </summary>
              <p className="mt-3 text-zinc-600 dark:text-zinc-300">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="tools-heading">
        <h2 id="tools-heading" className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
          {text.tools}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {tools.map((tool) => (
            <ToolCard key={tool.path} tool={tool} />
          ))}
        </div>
      </section>
    </article>
  );
};

export default GuidePage;
