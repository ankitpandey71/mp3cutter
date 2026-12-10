import { conversionTools, getToolByPath, mainTools, tools, type Tool } from "@/lib/tools";

/**
 * The help assistant's brain: a small search engine over what the site
 * already says about itself — every tool's description, steps and FAQs, plus
 * a few site-wide facts. It runs in the browser, so nothing typed into the
 * chat leaves the device, and it can only ever repeat what the pages say:
 * no invented features.
 */

export interface AssistantLink {
  href: string;
  label: string;
}

export interface AssistantReply {
  text: string;
  /** Numbered how-to steps, when the answer is "use this tool" */
  steps?: string[];
  links: AssistantLink[];
  /** Follow-up questions to offer as chips */
  suggestions: string[];
  /** Path of the tool the answer was about, so follow-ups ("how long can it be?") stay on topic */
  topic?: string;
  /** False when nothing matched and the reply is the fallback */
  matched: boolean;
}

export interface AssistantContext {
  /** The page the visitor is on */
  path?: string;
  /** `topic` of the previous answer */
  topic?: string;
}

// ---------- text processing ----------

const STOPWORDS = new Set(
  (
    "a an the i im i'm me my mine we our you your it its it's is are was were be been am can could do does did " +
    "how what which who whom why when where to of in on for with from by at and or if so this that these those " +
    "there here please want wanna need like just get got make made into up about any some will would should " +
    "not no yes there's thing things way use using tool tools site website snipaudio mp3cutkaro karo online " +
    "kya ye yeh hai hain ka ki ke ko se aur bhi tha ho " +
    "का की के में से को है हैं और या भी कर करें करे क्या ये यह"
  ).split(" ")
);

/** Words people use for the same job, mapped onto the words the pages use */
const SYNONYMS: Record<string, string[]> = {
  trim: ["cut"],
  crop: ["cut"],
  snip: ["cut"],
  shorten: ["cut"],
  clip: ["cut"],
  chop: ["cut"],
  split: ["cut"],
  merge: ["join"],
  combine: ["join"],
  concatenate: ["join"],
  stitch: ["join"],
  append: ["join"],
  louder: ["volume", "boost"],
  loud: ["volume"],
  amplify: ["volume", "boost"],
  quiet: ["volume"],
  faster: ["speed"],
  slower: ["speed"],
  tempo: ["speed"],
  backwards: ["reverse"],
  backward: ["reverse"],
  mic: ["record"],
  microphone: ["record"],
  improve: ["enhance"],
  clean: ["enhance"],
  clearer: ["enhance"],
  pause: ["silence"],
  pauses: ["silence"],
  gaps: ["silence"],
  tone: ["ringtone"],
  alarm: ["ringtone"],
  key: ["pitch"],
  semitone: ["pitch"],
  semitones: ["pitch"],
  deeper: ["pitch"],
  whatsapp: ["opus"],
  telegram: ["opus"],
  memo: ["m4a"],
  memos: ["m4a"],
  gana: ["song"],
  gaana: ["song"],
  gane: ["song"],
  gaane: ["song"],
  // Devanagari spellings of the Hinglish words the Hindi page uses
  गाना: ["song", "gana"],
  गाने: ["song", "gana"],
  कट: ["cut"],
  काटें: ["cut"],
  काटे: ["cut"],
  रिंगटोन: ["ringtone"],
  कैसे: ["kaise"],
  बनाएं: ["banaye"],
  बनाए: ["banaye"],
  बनाये: ["banaye"],
  फ्री: ["free"],
  जोड़ें: ["join"],
};

/** A light stemmer, enough to match "cutting", "cutter" and "cut" */
const stem = (word: string): string => {
  if (!/^[a-z]+$/.test(word) || word.length <= 3) return word;
  let s = word;
  if (s.endsWith("ies") && s.length > 4) s = `${s.slice(0, -3)}y`;
  else if (/(ss|x|ch|sh)es$/.test(s)) s = s.slice(0, -2);
  else if (s.endsWith("s") && !s.endsWith("ss")) s = s.slice(0, -1);
  if (s.endsWith("ing") && s.length > 5) s = s.slice(0, -3);
  else if (s.endsWith("ed") && s.length > 4) s = s.slice(0, -2);
  else if (s.endsWith("er") && s.length > 5) s = s.slice(0, -2);
  if (/([b-df-hj-np-tv-z])\1$/.test(s) && !/(ll|ss|zz)$/.test(s)) s = s.slice(0, -1);
  if (s.endsWith("e") && s.length > 4) s = s.slice(0, -1);
  return s;
};

const normalize = (text: string): string =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();

/** Each word of a question with its synonyms: the word counts as matched if any form of it is */
const wordGroups = (text: string): string[][] => {
  const groups: string[][] = [];
  for (const word of normalize(text).split(" ")) {
    if (!word || STOPWORDS.has(word)) continue;
    groups.push([stem(word), ...(SYNONYMS[word] ?? []).map(stem)]);
  }
  return groups;
};

export const tokenize = (text: string, expand = false): string[] => {
  const out: string[] = [];
  for (const word of normalize(text).split(" ")) {
    if (!word || STOPWORDS.has(word)) continue;
    out.push(stem(word));
    if (expand) for (const synonym of SYNONYMS[word] ?? []) out.push(stem(synonym));
  }
  return out;
};

// ---------- the index ----------

interface Fact {
  question: string;
  answer: string;
  /** Extra words people use when asking it */
  terms: string;
  link?: AssistantLink;
}

/** Site-wide answers that don't belong to one tool. Keep them in step with lib/llms.ts. */
const FACTS: Fact[] = [
  {
    question: "Is MP3 Cut Karo free?",
    answer:
      "Yes. Every tool is free, with no sign-up, no watermark and no limit on how many files you process.",
    terms: "free cost costs price pay paid money subscription premium pro signup sign register account login watermark trial",
  },
  {
    question: "Are my files uploaded anywhere?",
    answer:
      "No. Every tool runs in your browser, so your audio never leaves your device — and nothing you type in this chat is sent anywhere either.",
    terms: "privacy private upload uploaded uploading server servers safe secure security data store stored cloud delete",
    link: { href: "/privacy", label: "Privacy policy" },
  },
  {
    question: "Which file formats can I use?",
    answer:
      "You can open MP3, WAV, M4A, AAC, OGG, Opus and FLAC files, plus the soundtrack of most MP4, MOV and WEBM videos. Downloads are MP3 (128–320 kbps) or lossless WAV, and the Ringtone Maker can also save an M4R for iPhone.",
    terms: "format formats support supported file type types extension open export download save output input",
    link: { href: "/audio-converter", label: "Open Audio Converter" },
  },
  {
    question: "Is there a file size limit?",
    answer:
      "Files up to 1 GB open. In practice the limit is your device's memory: hours of audio are fine on a computer, while very long files can fail on a phone.",
    terms: "size limit limits big large huge long maximum max gb mb hour hours length memory crash",
  },
  {
    question: "Why won't my file open?",
    answer:
      "Usually your browser can't decode that format. Opus files need Safari 17 or later, Apple Lossless M4A files only open in Safari, songs from Apple Music are copy-protected everywhere, and a video with no sound has nothing to extract. Try Chrome or Edge, or a different copy of the file.",
    terms: "open opening won't wont doesn't doesnt work working error failed fail fails broken corrupt load loading decode unsupported read",
  },
  {
    question: "Can I undo a change?",
    answer:
      "Your original file is never changed: every tool works on a copy and downloads a new file. To start again, just drop the file in again — inside the cutter you can also move the selection as often as you like before downloading.",
    terms: "undo revert redo mistake wrong original overwrite overwritten replace back",
  },
  {
    question: "How long does processing take?",
    answer:
      "Usually a few seconds. Everything runs on your device, so it depends on how fast it is and how long the file is — a whole album on an older phone can take a minute.",
    terms: "long take takes time fast quick wait waiting processing slow stuck loading",
  },
  {
    question: "Does MP3 Cut Karo work offline?",
    answer:
      "You need an internet connection to open MP3 Cut Karo, but the audio itself is processed on your device, never on a server.",
    terms: "offline internet connection wifi data network",
  },
  {
    question: "Can I make a clip for TikTok, Reels or Shorts?",
    answer:
      "Yes. In the MP3 Cutter, the preset buttons set the selection to TikTok (15 or 30 seconds), Instagram Reels (90), YouTube Shorts (60) or WhatsApp status (30) in one tap — then slide it to the part you want.",
    terms: "tiktok reels reel instagram shorts short status story stories preset presets clip seconds length",
    link: { href: "/", label: "Open MP3 Cutter" },
  },
  {
    question: "Can I remove background noise?",
    answer:
      "Partly. Auto Enhance can pull down a noisy background in a recording you already have, and the Voice Recorder's noise suppression keeps it out while you record. Neither can fully remove loud noise, like traffic or music.",
    terms: "noise noisy background hiss hum denoise denoising reduce reduction remove cancel cancellation",
  },
  {
    question: "Can MP3 Cut Karo remove vocals?",
    answer:
      "No — there's no vocal remover or karaoke tool, and none of the tools can separate a voice from the music behind it.",
    terms: "vocal vocals remove remover karaoke instrumental acapella isolate separate separation stems",
  },
  {
    question: "Can I download audio from YouTube or a link?",
    answer:
      "No. MP3 Cut Karo only works with files on your device — it can't download from YouTube, Instagram, Spotify or any other site. If you have a video saved on your device, Video to MP3 pulls out its sound.",
    terms: "youtube link links url urls instagram spotify soundcloud facebook download downloader paste website",
  },
  {
    question: "Can it turn speech into text?",
    answer: "No. MP3 Cut Karo edits audio; it doesn't transcribe speech or make subtitles.",
    terms: "transcribe transcription text subtitle subtitles caption captions speech words dictation",
  },
  {
    question: "Is there an equalizer or bass boost?",
    answer:
      "There's no manual equalizer or bass boost. The Volume Booster raises overall loudness, and Auto Enhance corrects the tonal balance of a recording automatically with gentle EQ.",
    terms: "equalizer equaliser eq bass boost treble",
  },
  {
    question: "Does it work on my phone?",
    answer:
      "Yes. MP3 Cut Karo works in current Chrome, Edge, Firefox and Safari on Android, iPhone, Windows and Mac — there's no app to install.",
    terms: "phone mobile android iphone ipad tablet browser browsers chrome safari firefox edge install windows mac pc laptop computer",
  },
];

interface Doc {
  kind: "tool" | "faq" | "fact";
  tool?: Tool;
  question?: string;
  answer: string;
  link?: AssistantLink;
  counts: Map<string, number>;
  length: number;
  /** Multi-word search phrases ("m4a to mp3") that, typed in full, point straight at this doc */
  phrases: string[];
  /** For questions: their words, to spot the visitor asking (nearly) the same thing */
  questionTokens?: Set<string>;
  /** For questions: the question as typed, normalised, to spot it asked word for word */
  questionText?: string;
}

const repeat = (text: string, times: number): string => Array(times).fill(text).join(" ");

const makeDoc = (base: Omit<Doc, "counts" | "length">, text: string): Doc => {
  const counts = new Map<string, number>();
  const tokens = tokenize(text);
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return { ...base, counts, length: tokens.length };
};

/** Phrases as word sequences, so "change the pitch of a song" still matches "change pitch of song" */
const phrasesOf = (tool: Tool): string[] =>
  [
    ...new Set(
      [...tool.keywords, ...(tool.aliases ?? []), tool.name, tool.stepsTitle].map((phrase) => tokenize(phrase).join(" "))
    ),
  ].filter(
    (phrase) => phrase.includes(" ")
  );

const buildIndex = (): Doc[] => {
  const docs: Doc[] = [];
  const seenFaqs = new Set<string>();
  for (const tool of tools) {
    docs.push(
      makeDoc(
        { kind: "tool", tool, answer: tool.intro, phrases: phrasesOf(tool) },
        [
          repeat(tool.name, 3),
          repeat((tool.aliases ?? []).join(" "), 2),
          repeat(tool.kicker ?? "", 2),
          repeat(tool.tagline, 2),
          repeat(tool.stepsTitle, 2),
          tool.keywords.join(" "),
          tool.description,
        ].join(" ")
      )
    );
    for (const faq of tool.faqs) {
      // Shared FAQs (privacy, quality) are indexed once, under the first tool that lists them
      const key = `${faq.question}\n${faq.answer}`;
      if (seenFaqs.has(key)) continue;
      seenFaqs.add(key);
      docs.push(
        makeDoc(
          {
            kind: "faq",
            tool,
            question: faq.question,
            answer: faq.answer,
            phrases: [],
            questionTokens: new Set(tokenize(faq.question)),
            questionText: normalize(faq.question),
          },
          `${repeat(faq.question, 3)} ${faq.answer} ${tool.name}`
        )
      );
    }
  }
  for (const fact of FACTS) {
    docs.push(
      makeDoc(
        {
          kind: "fact",
          question: fact.question,
          answer: fact.answer,
          link: fact.link,
          phrases: [],
          questionTokens: new Set(tokenize(fact.question)),
          questionText: normalize(fact.question),
        },
        `${repeat(fact.question, 3)} ${repeat(fact.terms, 2)} ${fact.answer}`
      )
    );
  }
  return docs;
};

let index: { docs: Doc[]; idf: Map<string, number>; avgLength: number } | undefined;

const getIndex = () => {
  if (index) return index;
  const docs = buildIndex();
  const df = new Map<string, number>();
  for (const doc of docs) for (const token of doc.counts.keys()) df.set(token, (df.get(token) ?? 0) + 1);
  const idf = new Map<string, number>();
  for (const [token, n] of df) idf.set(token, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)));
  const avgLength = docs.reduce((sum, d) => sum + d.length, 0) / docs.length;
  index = { docs, idf, avgLength };
  return index;
};

// ---------- search ----------

const K1 = 1.2;
const B = 0.6;
/** Below this the best match is a guess, and the visitor gets the fallback instead */
const MIN_SCORE = 2.2;
/** How much of the question (weighted by rarity) the best match must account for */
const MIN_COVERAGE = 0.45;

/** Hinglish or Devanagari: the visitor is asking in Hindi */
const HINDI_WORDS =
  /\b(kaise|kese|kare|karen|karein|karna|karne|karte|wala|wali|banaye|banayen|banana|gana|gaana|gane|bich|beech|kya|nahi|nahin|chahiye|mein|hindi|apne)\b/i;
const asksInHindi = (text: string): boolean => /[\u0900-\u097F]/.test(text) || HINDI_WORDS.test(text);

interface Hit {
  doc: Doc;
  score: number;
  /** Share of the question's weight that this doc matched */
  coverage: number;
}

const search = (message: string, context: AssistantContext): Hit[] => {
  const { docs, idf, avgLength } = getIndex();
  const query = [...new Set(tokenize(message, true))];
  if (query.length === 0) return [];
  const words = new Set(tokenize(message));
  const sequence = ` ${tokenize(message).join(" ")} `;
  const typed = normalize(message);
  const hindi = asksInHindi(message);
  // A word no page uses counts as heavily as the rarest word the site has
  const unknownWeight = Math.log(1 + docs.length);
  const weightOf = (token: string) => idf.get(token) ?? unknownWeight;
  const groups = wordGroups(message);
  // A word weighs as much as its most common known form, so a Devanagari word the
  // pages spell in Latin script isn't treated as an unknown one
  const groupWeight = (group: string[]) => Math.min(...group.map(weightOf));
  const totalWeight = groups.reduce((sum, group) => sum + groupWeight(group), 0);

  return docs
    .map((doc) => {
      let score = 0;
      let matched = 0;
      for (const group of groups) if (group.some((token) => doc.counts.has(token))) matched += groupWeight(group);
      for (const token of query) {
        const tf = doc.counts.get(token);
        if (!tf) continue;
        score += (weightOf(token) * tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * doc.length) / avgLength));
      }
      let phraseBonus = 0;
      for (const phrase of doc.phrases) {
        const padded = ` ${phrase} `;
        // The visitor typed one of the tool's own phrases, or their whole question is part of one
        if (sequence.includes(padded)) phraseBonus = Math.max(phraseBonus, 2 + phrase.split(" ").length);
        else if (query.length >= 2 && padded.includes(sequence)) phraseBonus = Math.max(phraseBonus, 1 + words.size);
      }
      score += phraseBonus;
      // Asking a question the site answers, word for word, beats any keyword match; nearly
      // the same words only helps a little, since "speed without changing pitch" and
      // "pitch without changing speed" share every word
      if (doc.questionText === typed) score += 25;
      else if (doc.questionTokens && doc.questionTokens.size > 0 && words.size > 0) {
        let shared = 0;
        for (const token of words) if (doc.questionTokens.has(token)) shared++;
        const overlap = shared / new Set([...words, ...doc.questionTokens]).size;
        if (overlap >= 0.85) score += 10 * overlap;
        else if (overlap >= 0.6) score += 3 * overlap;
      }
      if (score > 0 && doc.tool) {
        // The Hindi page answers Hindi questions; English ones belong to the English pages
        if (doc.tool.language === "hi") score *= hindi ? 1.3 : 0.3;
        if (doc.tool.path === context.topic) score *= 1.15;
        else if (doc.tool.path === context.path) score *= 1.1;
      }
      return { doc, score, coverage: totalWeight > 0 ? matched / totalWeight : 0 };
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score);
};

// ---------- replies ----------


const toolLink = (tool: Tool): AssistantLink => ({ href: tool.path, label: `Open ${tool.name}` });

/** Every tool an answer mentions by name, so "use the Audio Converter" becomes a link */
const linksIn = (text: string, except: Set<string>): AssistantLink[] =>
  [...mainTools, ...conversionTools]
    .filter((tool) => !except.has(tool.path) && text.includes(tool.name))
    .map(toolLink);

const DEFAULT_STARTERS = [
  "How do I cut a song?",
  "How do I merge MP3 files?",
  "How do I make an iPhone ringtone?",
  "Are my files uploaded anywhere?",
];

const MORE = "What else can MP3 Cut Karo do?";

/** The language of the page at `path`, for the chat's own labels */
export const pageLanguage = (path?: string): string => (path ? getToolByPath(path)?.language : undefined) ?? "en";

/** Questions to offer before anything has been asked, tuned to the page */
export const starterQuestions = (path?: string): string[] => {
  const tool = path ? getToolByPath(path) : undefined;
  if (!tool || path === "/") return DEFAULT_STARTERS;
  return [...tool.faqs.slice(0, 3).map((faq) => faq.question), MORE];
};

export const welcome = (path?: string): AssistantReply => {
  const hindi = path ? getToolByPath(path)?.language === "hi" : false;
  return {
    text: hindi
      ? "नमस्ते! मैं MP3 Cut Karo के बारे में आपके सवालों के जवाब दे सकता हूँ — गाना कट करना, जोड़ना, बदलना या रिंगटोन बनाना। कुछ भी पूछें।"
      : "Hi! I can help you use MP3 Cut Karo — ask me how to cut, join, convert or edit audio, or which tool fits your job.",
    links: [],
    suggestions: starterQuestions(path),
    matched: true,
  };
};

const capabilities = (): AssistantReply => ({
  text: `MP3 Cut Karo has ${mainTools.length} free tools, and every one runs in your browser. There are also one-step converters for M4A, WAV, FLAC, Opus and MP4 to MP3.`,
  links: [...mainTools, ...conversionTools].map((tool) => ({ href: tool.path, label: tool.name })),
  suggestions: ["Are my files uploaded anywhere?", "Which file formats can I use?"],
  matched: true,
});

const fallback = (message: string): AssistantReply => ({
  text: asksInHindi(message)
    ? "माफ़ कीजिए, मुझे इसका जवाब नहीं मिला। मैं गाना कट करने, जोड़ने, कन्वर्ट करने और रिंगटोन बनाने के बारे में बता सकता हूँ — नीचे दिया कोई सवाल चुनें।"
    : "Sorry, I couldn't find that in MP3 Cut Karo's help. I can answer questions about cutting, joining, converting and editing audio — try one of these, or browse all the tools.",
  links: [{ href: "/tools", label: "See all tools" }],
  suggestions: DEFAULT_STARTERS,
  matched: false,
});

const GREETING = /^(hi+|hello|hey+|hiya|yo|namaste|namaskar|नमस्ते|नमस्कार|good (morning|afternoon|evening))\b[\s!.]*$/i;
const THANKS = /^(thanks?|thank you|thx|ty|cheers|great|cool|ok(ay)?|nice|awesome|shukriya|dhanyavaad|dhanyavad|धन्यवाद|शुक्रिया)\b.{0,20}$/i;
const CAPABILITIES =
  /(what (else )?can (you|it|snipaudio|mp3 ?cut ?karo|this) do|what (tools|features)|list (of )?(all )?(the )?(tools|features)|all (the )?(tools|features)|^help\??$|^features\??$)/i;

/** Answers one message. Pure and synchronous: the chat UI calls it directly. */
export const answer = (message: string, context: AssistantContext = {}): AssistantReply => {
  const trimmed = message.trim().slice(0, 300);
  if (!trimmed) return fallback(trimmed);

  if (GREETING.test(trimmed)) return welcome(context.path);
  if (THANKS.test(trimmed)) {
    return {
      text: asksInHindi(trimmed) ? "आपका स्वागत है! कुछ और पूछना हो तो बताइए।" : "You're welcome! Ask me anything else about MP3 Cut Karo.",
      links: [],
      suggestions: [],
      topic: context.topic,
      matched: true,
    };
  }
  if (CAPABILITIES.test(trimmed)) return capabilities();

  const hits = search(trimmed, context);
  const best = hits[0];
  if (!best || best.score < MIN_SCORE || best.coverage < MIN_COVERAGE) return fallback(trimmed);

  const { doc } = best;
  const tool = doc.tool;
  const onPage = new Set(context.path ? [context.path] : []);

  if (doc.kind === "fact") {
    return {
      text: doc.answer,
      links: [
        ...(doc.link && !onPage.has(doc.link.href) ? [doc.link] : []),
        ...linksIn(doc.answer, new Set([...onPage, ...(doc.link ? [doc.link.href] : [])])),
      ].slice(0, 3),
      suggestions: FACTS.filter((f) => f.question !== doc.question)
        .slice(0, 2)
        .map((f) => f.question),
      topic: context.topic,
      matched: true,
    };
  }

  if (!tool) return fallback(trimmed);
  const isHere = tool.path === context.path;
  const links = [...(isHere ? [] : [toolLink(tool)]), ...linksIn(doc.answer, new Set([tool.path, ...onPage]))].slice(0, 3);

  if (doc.kind === "tool") {
    const hindi = tool.language === "hi";
    const lead = isHere
      ? hindi
        ? "आप सही पेज पर हैं — ऊपर फ़ाइल डालें।"
        : `You're on the right page: the ${tool.name} does this.`
      : hindi
        ? `${tool.name} इस्तेमाल करें।`
        : `Use the ${tool.name}.`;
    return {
      text: `${lead} ${tool.intro}`,
      steps: tool.steps.map((step) => `${step.title} — ${step.body}`),
      links,
      suggestions: tool.faqs.slice(0, 2).map((faq) => faq.question),
      topic: tool.path,
      matched: true,
    };
  }

  return {
    text: doc.answer,
    links,
    suggestions: tool.faqs
      .filter((faq) => faq.question !== doc.question)
      .slice(0, 2)
      .map((faq) => faq.question),
    topic: tool.path,
    matched: true,
  };
};
