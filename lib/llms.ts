import { siteConfig } from "@/lib/site";
import { guides } from "@/lib/guides";
import { conversionTools, groupOf, mainTools, tools, type Tool } from "@/lib/tools";

/**
 * Generative-engine (GEO) summaries of the site, served as /llms.txt and
 * /llms-full.txt per https://llmstxt.org. Both are built from the tool
 * registry so they stay in sync with the pages themselves.
 */

const toolUrl = (tool: Tool) => `${siteConfig.url}${tool.path === "/" ? "" : tool.path}`;

/** "Also known as: …" — lets an answer engine match "audio trimmer" or "song cutter" to the right tool. */
const alsoKnownAs = (tool: Tool) => (tool.aliases?.length ? ` Also known as: ${tool.aliases.join(", ")}.` : "");

const toolLink = (tool: Tool) => `- [${tool.name}](${toolUrl(tool)}): ${tool.description}${alsoKnownAs(tool)}`;

const keyFacts = [
  "Runs entirely in the browser with the Web Audio API — audio files are never uploaded to a server.",
  "Free, with no signup, no watermark and no file-count limits.",
  "Opens MP3, WAV, M4A, AAC, OGG, Opus and FLAC files, plus the soundtrack of most MP4 and WEBM videos; exports MP3 (128–320 kbps) or lossless WAV.",
  "The cutter can keep a selection, or cut a section out of the middle and join the rest with a click-free crossfade.",
  "Works in current Chrome, Edge, Firefox and Safari on desktop and mobile; files up to 1 GB open, limited in practice by the device's memory.",
];

const header = () =>
  [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.description}`,
    "",
    `${siteConfig.name} is a set of free, private, browser-based audio tools at ${siteConfig.url}.`,
    "",
    `Last updated: ${siteConfig.updated}`,
    "",
    "Key facts:",
    ...keyFacts.map((fact) => `- ${fact}`),
  ].join("\n");

export const buildLlmsTxt = () =>
  [
    header(),
    "",
    "## Tools",
    "",
    ...mainTools.map(toolLink),
    "",
    "## Format conversions",
    "",
    ...conversionTools.map(toolLink),
    "",
    "## Other languages",
    "",
    ...tools.filter((tool) => groupOf(tool) === "translation").map(toolLink),
    "",
    "## Guides",
    "",
    ...guides.map((guide) => `- [${guide.metaTitle}](${siteConfig.url}${guide.path}): ${guide.answer}`),
    "",
    "## Site",
    "",
    `- [All tools](${siteConfig.url}/tools): Directory of every ${siteConfig.name} tool`,
    `- [About](${siteConfig.url}/about): Why ${siteConfig.name} processes audio on-device`,
    `- [Privacy Policy](${siteConfig.url}/privacy): What data the site collects`,
    "",
    "## Optional",
    "",
    `- [Full content](${siteConfig.url}/llms-full.txt): Every tool's features, how-to steps and FAQs in one file`,
    "",
  ].join("\n");

const toolSection = (tool: Tool) =>
  [
    `## ${tool.name}`,
    "",
    `URL: ${toolUrl(tool)}`,
    "",
    `${tool.description}${alsoKnownAs(tool)}`,
    "",
    tool.intro,
    "",
    "### Features",
    "",
    ...tool.features.map((f) => `- **${f.title}:** ${f.body}`),
    "",
    `### ${tool.stepsTitle}`,
    "",
    ...tool.steps.map((s, i) => `${i + 1}. **${s.title}:** ${s.body}`),
    "",
    "### FAQ",
    "",
    ...tool.faqs.flatMap((faq) => [`**${faq.question}**`, "", faq.answer, ""]),
  ].join("\n");

export const buildLlmsFullTxt = () =>
  [header(), "", ...tools.map(toolSection)].join("\n").trimEnd() + "\n";
