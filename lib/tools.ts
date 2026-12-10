import type { EffectId } from "@/components/processor/effects";
import { siteConfig } from "@/lib/site";

/*
 * Search copy below is matched to real queries: Google autocomplete for each
 * tool in the US and India (Dec 2026). Titles lead with the most-typed phrase,
 * descriptions carry the next two or three, and FAQ questions are worded the
 * way people ask them ("How do I cut a song on iPhone or Android?"). Keywords
 * only list phrasings the tool genuinely serves — nothing for YouTube links,
 * apps or features that don't exist here.
 */

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolFeature {
  title: string;
  body: string;
  icon: string;
}

/**
 * Where a page is listed. "tool" pages fill the tool grids; "conversion" pages
 * are one-format landing pages (M4A to MP3…) shown as links instead, so they
 * don't crowd the grids; "translation" pages are the same tool in another
 * language, reached through the language links and hreflang.
 */
export type ToolGroup = "tool" | "conversion" | "translation";

export interface Tool {
  /** Route path, "/" for the home cutter */
  path: string;
  /** Set for tools served by the shared AudioProcessor via app/[tool] */
  effect?: EffectId;
  /** Defaults to "tool" */
  group?: ToolGroup;
  /** Path of the tool this page specialises, shown as the parent in its breadcrumb */
  parent?: string;
  /** BCP 47 language of the page copy; defaults to the site language */
  language?: string;
  /** This page in other languages, by BCP 47 code (including its own) — becomes hreflang */
  languages?: Record<string, string>;
  /** Dropzone heading, e.g. "Drop your M4A file here" */
  dropLabel?: string;
  name: string;
  /** One-liner for tool cards and nav */
  tagline: string;
  /** Page <title>; the home page uses it verbatim, others get the site template */
  metaTitle: string;
  description: string;
  /** Search phrases for the keywords meta tag and schema.org keywords, most important first */
  keywords: string[];
  /** Other names people search for this tool by; becomes schema.org alternateName */
  aliases?: string[];
  badge: string;
  /** Short search phrase shown above the headline, inside the h1; defaults to the name */
  kicker?: string;
  heading: { before: string; highlight: string };
  intro: string;
  icon: string;
  features: ToolFeature[];
  stepsTitle: string;
  steps: { title: string; body: string }[];
  faqs: ToolFaq[];
}

// Heroicons (outline) path data
export const icons = {
  scissors:
    "m7.848 8.25 1.536.887M7.848 8.25a3 3 0 1 1-5.196-3 3 3 0 0 1 5.196 3Zm1.536.887a2.165 2.165 0 0 1 1.083 1.839c.005.351.054.695.14 1.024M9.384 9.137l2.077 1.199M7.848 15.75l1.536-.887m-1.536.887a3 3 0 1 1-5.196 3 3 3 0 0 1 5.196-3Zm1.536-.887a2.165 2.165 0 0 0 1.083-1.838c.005-.352.054-.695.14-1.025m-1.223 2.863 2.077-1.199m0-3.328a4.323 4.323 0 0 1 2.068-1.379l5.325-1.628a4.5 4.5 0 0 1 2.48-.044l.803.215-7.794 4.5m-2.882-1.664A4.33 4.33 0 0 0 10.607 12m3.736 0 7.794 4.5-.802.215a4.5 4.5 0 0 1-2.48-.043l-5.326-1.629a4.324 4.324 0 0 1-2.068-1.379M14.343 12l-2.882 1.664",
  phone:
    "M10.5 1.5H8.25A2.25 2.25 0 0 0 6 3.75v16.5a2.25 2.25 0 0 0 2.25 2.25h7.5A2.25 2.25 0 0 0 18 20.25V3.75a2.25 2.25 0 0 0-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3",
  link:
    "M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244",
  lock:
    "M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z",
  sparkles:
    "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z",
  bolt: "m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z",
  bars:
    "M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5",
  convert: "M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5",
  video:
    "m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z",
  speaker:
    "M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z",
  forward:
    "M3 8.689c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 0 1 0 1.954l-7.108 4.061A1.125 1.125 0 0 1 3 16.811V8.69ZM12.75 8.689c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 0 1 0 1.954l-7.108 4.061a1.125 1.125 0 0 1-1.683-.977V8.69Z",
  note:
    "m9 9 10.5-3m0 6.553v3.75a2.25 2.25 0 0 1-1.632 2.163l-1.32.377a1.803 1.803 0 1 1-.99-3.467l2.31-.66a2.25 2.25 0 0 0 1.632-2.163Zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 0 1-1.632 2.163l-1.32.377a1.803 1.803 0 0 1-.99-3.467l2.31-.66A2.25 2.25 0 0 0 9 15.553Z",
  mute:
    "M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z",
  trend: "M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941",
  uturn: "M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3",
  plus: "M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  mic: "M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z",
  wand:
    "M9.53 16.122a3 3 0 0 0-5.78 1.128 2.25 2.25 0 0 1-2.4 2.245 4.5 4.5 0 0 0 8.4-2.245c0-.399-.078-.78-.22-1.128Zm0 0a15.998 15.998 0 0 0 3.388-1.62m-5.043-.025a15.994 15.994 0 0 1 1.622-3.395m3.42 3.42a15.995 15.995 0 0 0 4.764-4.648l3.876-5.814a1.151 1.151 0 0 0-1.597-1.597L14.146 6.32a15.996 15.996 0 0 0-4.649 4.763m3.42 3.42a6.776 6.776 0 0 0-3.42-3.42",
  bell:
    "M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0",
};

const privacyFeature: ToolFeature = {
  title: "Private by design",
  body: "Decoding, editing and encoding all run in your browser tab. Nothing is uploaded.",
  icon: icons.lock,
};

const freeFeature: ToolFeature = {
  title: "Instant & free",
  body: "No signup, no watermark, no waiting in a queue. Drop a file and go.",
  icon: icons.bolt,
};

const formatsFaq: ToolFaq = {
  question: "Which audio formats are supported?",
  answer:
    "You can open MP3, WAV, M4A, AAC, OGG, Opus and FLAC files, plus the soundtrack of most MP4 and WEBM videos — anything your browser can decode — and export the result as MP3 (128–320 kbps) or lossless WAV.",
};

const privacyFaq: ToolFaq = {
  question: "Are my audio files uploaded to a server?",
  answer:
    "No. Your files are decoded, edited and encoded entirely inside your browser using the Web Audio API. They never leave your device.",
};

export const mp3Cutter: Tool = {
  path: "/",
  name: "MP3 Cutter",
  tagline: "Trim any audio file to the exact part you need.",
  // The home page's metadata comes from the layout, so it shares siteConfig's copy
  metaTitle: siteConfig.title,
  description: siteConfig.description,
  keywords: siteConfig.keywords,
  aliases: ["Audio Cutter", "MP3 Trimmer", "Audio Trimmer", "Song Cutter", "Music Cutter"],
  languages: { en: "/", hi: "/hi" },
  badge: "Runs 100% in your browser",
  kicker: "Free Online MP3 & Audio Cutter",
  heading: { before: "Cut audio with", highlight: "studio precision" },
  intro:
    "Trim a song, clip the audio from a video, or cut a part out of the middle. Free, private and fast — your audio is never uploaded anywhere.",
  icon: icons.scissors,
  features: [
    privacyFeature,
    {
      title: "Keep it or cut it out",
      body: "Save just the part you select, or delete it from the middle and join the rest. Export MP3 up to 320 kbps or lossless WAV, with fades.",
      icon: icons.sparkles,
    },
    freeFeature,
  ],
  stepsTitle: "How to cut a song or MP3 online",
  steps: [
    { title: "Drop your file", body: "MP3, WAV, M4A, OGG, FLAC — or a video." },
    { title: "Select the part", body: "Drag the handles, type exact times, or tap a preset like TikTok 15s." },
    { title: "Keep or cut out", body: "Download the selection, or remove it and keep the rest. Add fades." },
    { title: "Download", body: "Export as MP3 or WAV in one click." },
  ],
  faqs: [
    {
      question: "Is MP3 Cut Karo really free?",
      answer:
        "Yes. Cutting, fading and exporting are completely free, with no watermark, no sign-up or login, and no limit on the number of files.",
    },
    privacyFaq,
    formatsFaq,
    {
      question: "How do I cut out the middle of a song?",
      answer:
        "Select the part you want to remove, switch the selection to “Cut it out”, and download. MP3 Cut Karo deletes the highlighted section and joins the two ends with a tiny crossfade, so there's no click at the join. Use “Preview the cut” to hear it first.",
    },
    {
      question: "Can I cut an MP3 without losing quality?",
      answer:
        "Saving re-encodes the audio, so choose 320 kbps — the highest MP3 quality — to keep it sounding like the original, or WAV for a lossless copy. The default 192 kbps already sounds the same as the source to most listeners.",
    },
    {
      question: "Can I cut the audio from a video?",
      answer:
        "Yes. Drop an MP4, MOV or WEBM video and the cutter opens its soundtrack — select the part you want and download it as MP3 or WAV. To save the whole soundtrack instead, use Video to MP3.",
    },
    {
      question: "How do I cut a song on iPhone or Android?",
      answer:
        "Open MP3 Cut Karo in Safari or Chrome — there's no app to install. Tap the drop area to pick a song from Files or your music folder, drag the handles or use “Start at playhead” and “End at playhead” to set the cut, then download. It works the same way on Windows, Mac, Linux and iPad.",
    },
    {
      question: "Can I also join MP3 files or make a ringtone?",
      answer:
        "Yes. The Audio Joiner merges several MP3s or other audio files into one track, with a gap or crossfade between them, and the Ringtone Maker turns the best 30 seconds of any song into a ringtone with fades. Both are free and run in your browser like the cutter.",
    },
    {
      question: "Is there a file size or length limit?",
      answer:
        "There's no fixed limit — files up to 1 GB can be opened, and the real ceiling is your device's memory. Hour-long recordings work on most computers; on phones, files under about an hour are safest.",
    },
  ],
};

export const ringtoneMaker: Tool = {
  path: "/ringtone-maker",
  name: "Ringtone Maker",
  tagline: "Turn any song into a ringtone for iPhone or Android.",
  metaTitle: "Ringtone Maker Online Free — MP3 & M4R for iPhone",
  description:
    "Make a ringtone from any song or video: pick the best part, add fades, and download an MP3 for Android or an M4R for iPhone. Free, no app, no upload.",
  keywords: [
    "ringtone maker",
    "ringtone maker online free",
    "ringtone cutter",
    "song to ringtone",
    "song to ringtone converter",
    "make ringtone from song",
    "make ringtone from video",
    "ringtone maker for iphone",
    "iphone ringtone maker online m4r",
    "m4r ringtone maker",
    "iphone ringtone without garageband",
    "ringtone maker android",
    "cut song for ringtone",
  ],
  aliases: ["Ringtone Cutter", "Song to Ringtone Converter"],
  badge: "Ringtone-ready in 30 seconds",
  kicker: "Free Ringtone Maker & Cutter",
  heading: { before: "Make a ringtone from", highlight: "any song" },
  intro:
    "We pre-select a 29-second clip — just under the iPhone's limit — with smooth fades: slide it to your favourite part and download. Works with songs and videos, on Android and iPhone. Free, private, no app needed.",
  icon: icons.bell,
  features: [
    {
      title: "Perfect length, preset",
      body: "Starts with a 29-second selection, just under the iPhone's 30-second limit, with gentle fades applied. Stretch it to 40 seconds for Android.",
      icon: icons.bell,
    },
    {
      title: "MP3 or M4R",
      body: "MP3 for Android and for iPhones on iOS 26 or later; M4R, Apple's ringtone format, for adding from a computer.",
      icon: icons.phone,
    },
    privacyFeature,
  ],
  stepsTitle: "How to make a ringtone from a song",
  steps: [
    { title: "Drop your song", body: "Any MP3, M4A, WAV or other audio file — or a video." },
    { title: "Slide the clip", body: "Drag the 29-second window to the best part." },
    { title: "Fine-tune fades", body: "Preview and adjust the fade in and out." },
    { title: "Download", body: "MP3 for Android or iPhone, or M4R to add from a computer." },
  ],
  faqs: [
    {
      question: "How long should a ringtone be?",
      answer:
        "Around 20–30 seconds works best. Android accepts any length. An iPhone takes a ringtone from the Files app or GarageBand only if it's under 30 seconds, and one synced from a computer up to 40. The clip starts at 29 seconds here and can be stretched to 40.",
    },
    {
      question: "How do I set a custom ringtone on Android or Samsung?",
      answer:
        "Download the MP3, then open Settings → Sound (on Samsung, Sounds and vibration) → Ringtone and choose the file from your Downloads folder. Some phones list it under “Add ringtone”, “My sounds” or a + button.",
    },
    {
      question: "How do I make an iPhone ringtone without GarageBand?",
      answer:
        "On iOS 26 or later you can do it all on the iPhone: make the ringtone here in Safari and download the MP3, then open it in the Files app, tap Share and choose Use as Ringtone. It has to be under 30 seconds, which is why the clip starts at 29. On older versions, add an M4R from a computer or import the MP3 into GarageBand.",
    },
    {
      question: "How do I add an M4R ringtone from a computer?",
      answer:
        "Choose M4R, download it and connect your iPhone, then drag the .m4r file onto the iPhone in Finder on a Mac or in iTunes on Windows; it appears under Settings → Sounds & Haptics → Ringtone. Recent macOS versions don't always accept the drag, so on iOS 26 or later the Files method is easier. Creating M4R files needs Chrome or Edge on Windows or Mac, or Safari 26 or later.",
    },
    {
      question: "Can I make a ringtone from a video?",
      answer:
        "Yes. Drop an MP4, MOV or WEBM video saved on your phone or computer and its soundtrack opens here, ready to trim into a ringtone.",
    },
    privacyFaq,
  ],
};

export const audioJoiner: Tool = {
  path: "/audio-joiner",
  name: "Audio Joiner",
  tagline: "Merge multiple MP3 or WAV files into one track.",
  metaTitle: "Audio Joiner — Merge MP3 & Combine Audio Files Free",
  description:
    "Merge MP3 files and combine audio into one track online. Join songs with a gap or crossfade, mix any formats, download MP3 or WAV — free, no upload, no sign-up.",
  keywords: [
    "audio joiner",
    "audio joiner online free",
    "mp3 joiner",
    "merge mp3 files",
    "merge audio files",
    "combine audio files into one",
    "join mp3 files online",
    "merge songs online",
    "mp3 joiner with fade effect",
    "crossfade songs online",
    "audio merger",
  ],
  aliases: ["MP3 Joiner", "MP3 Merger", "Audio Merger", "Audio Combiner"],
  badge: "Merge unlimited tracks for free",
  kicker: "Audio Joiner & MP3 Merger",
  heading: { before: "Join audio files into", highlight: "one seamless track" },
  intro:
    "Drop in your songs, voice notes or podcast segments, put them in order, and export a single file. Nothing is uploaded — it all happens on your device.",
  icon: icons.link,
  features: [
    {
      title: "Any mix of formats",
      body: "Combine MP3, WAV, M4A, OGG and FLAC in one go — they are matched automatically.",
      icon: icons.link,
    },
    privacyFeature,
    {
      title: "Gaps or crossfades",
      body: "Put silence between tracks or crossfade each song into the next, plus a fade in/out across the whole mix.",
      icon: icons.sparkles,
    },
  ],
  stepsTitle: "How to merge MP3 files into one",
  steps: [
    { title: "Add your files", body: "Drop several audio files at once." },
    { title: "Set the order", body: "Move tracks up or down, remove extras." },
    { title: "Choose options", body: "A gap or crossfade between tracks, fades and format." },
    { title: "Join & download", body: "Get one merged MP3 or WAV file." },
  ],
  faqs: [
    {
      question: "How many files can I join?",
      answer:
        "There is no fixed limit. Because merging happens in your browser, the practical limit is your device's memory — a few hours of audio works fine on most computers.",
    },
    {
      question: "Can I crossfade songs or add a gap between them?",
      answer:
        "Yes. Choose Gap to put up to 5 seconds of silence between tracks, or Crossfade to blend each song into the next over up to 10 seconds, like a DJ mix.",
    },
    {
      question: "Can I join files with different formats or sample rates?",
      answer:
        "Yes. Every file is decoded and converted to a common sample rate before joining, and mono files are mixed up to stereo when needed.",
    },
    {
      question: "Can I trim the songs before joining them?",
      answer:
        "Cut each file to the part you want with the MP3 Cutter first, then add the trimmed files here. Both tools are free, and nothing is uploaded by either.",
    },
    formatsFaq,
    privacyFaq,
  ],
};

const exportFaq: ToolFaq = {
  question: "Which formats can I download?",
  answer:
    "You can download MP3 (128, 192, 256 or 320 kbps) or lossless WAV. MP3 at 192 kbps is a good default for music and voice.",
};

const qualityFeature: ToolFeature = {
  title: "MP3 or lossless WAV",
  body: "Export MP3 from 128 to 320 kbps, or uncompressed WAV for maximum quality.",
  icon: icons.sparkles,
};

export const audioConverter: Tool = {
  path: "/audio-converter",
  effect: "convert",
  name: "Audio Converter",
  tagline: "Convert WAV, M4A, OGG, FLAC and more to MP3 or WAV.",
  // The exact format pairs ("m4a to mp3"…) belong to their own pages below, so
  // this page targets the general searches instead of competing with them
  metaTitle: "Audio Converter — Convert Audio to MP3 Online Free",
  description:
    "Convert audio to MP3 or WAV online — M4A, WAV, FLAC, OGG, AAC, Opus and more. Choose up to 320 kbps; free, instant, no upload and no sign-up.",
  keywords: [
    "audio converter",
    "convert audio to mp3",
    "audio to mp3 converter",
    "audio converter online free",
    "mp3 converter",
    "convert audio to mp3 online free",
    "audio converter to wav",
    "audio file converter",
    "convert audio to mp3 320kbps",
    "aac to mp3",
    "mp3 to wav",
  ],
  aliases: ["MP3 Converter", "Audio File Converter", "Audio to WAV Converter"],
  badge: "Convert in seconds, no upload",
  kicker: "Free Audio to MP3 Converter",
  heading: { before: "Convert any audio to", highlight: "MP3 or WAV" },
  intro:
    "Drop in an M4A, WAV, FLAC, OGG, AAC or Opus file and get a clean MP3 or WAV back. Conversion happens on your device, so even large files never get uploaded.",
  icon: icons.convert,
  features: [qualityFeature, privacyFeature, freeFeature],
  stepsTitle: "How to convert audio to MP3",
  steps: [
    { title: "Drop your file", body: "M4A, WAV, FLAC, OGG, AAC, Opus or WEBM." },
    { title: "Pick a format", body: "MP3 or lossless WAV." },
    { title: "Choose quality", body: "128–320 kbps for MP3." },
    { title: "Download", body: "Your converted file saves instantly." },
  ],
  faqs: [
    {
      question: "Are there converters for specific formats?",
      answer:
        "Yes — M4A to MP3, WAV to MP3, FLAC to MP3, Opus to MP3 and MP4 to MP3 each have their own page with tips for that format. They all use this same converter, so the results are identical.",
    },
    {
      question: "Can I convert WhatsApp voice notes (Opus) to MP3?",
      answer:
        "Yes. WhatsApp saves voice notes as .opus files — drop one in and save it as an MP3 that plays on any device. Opus opens in Chrome, Edge, Firefox and Safari 17 or later.",
    },
    {
      question: "Which formats can I convert from?",
      answer:
        "Anything your browser can decode: MP3, WAV, M4A, AAC, OGG, Opus, FLAC and WEBM in all modern browsers, plus the soundtrack of MP4 videos. Safari also opens AIFF and CAF.",
    },
    exportFaq,
    {
      question: "Can I convert FLAC or WAV to MP3 without losing quality?",
      answer:
        "MP3 is a compressed format, so some detail is always removed — but at 320 kbps the difference is inaudible to almost everyone. Choose WAV if you need a truly lossless copy.",
    },
    privacyFaq,
  ],
};

export const videoToMp3: Tool = {
  path: "/video-to-mp3",
  effect: "video-to-mp3",
  name: "Video to MP3",
  tagline: "Extract the audio track from MP4, MOV or WEBM videos.",
  // "mp4 to mp3" has its own page below; this one targets the general video searches
  metaTitle: "Video to MP3 Converter — Extract Audio from Video",
  description:
    "Extract audio from any video and save it as MP3 or WAV — MP4, MOV, WEBM, MKV or M4V, on PC, Mac, iPhone or Android. Free, and the video stays on your device.",
  keywords: [
    "video to mp3",
    "video to mp3 converter",
    "extract audio from video",
    "extract audio from video online free",
    "video to audio converter",
    "convert video to audio",
    "video to mp3 converter online free",
    "mov to mp3",
    "webm to mp3",
    "mkv to mp3",
  ],
  aliases: ["Video to Audio Converter", "Audio Extractor", "MOV to MP3 Converter"],
  badge: "Your video never leaves your device",
  kicker: "Video to MP3 Converter",
  heading: { before: "Pull the audio out of", highlight: "any video" },
  intro:
    "Turn an MP4, MOV or WEBM into an MP3 in a few seconds — perfect for saving a song, lecture or voice clip from your own recordings.",
  icon: icons.video,
  features: [
    {
      title: "Works with common video formats",
      body: "MP4, MOV, M4V and WEBM in every modern browser; MKV in Chrome and Edge.",
      icon: icons.video,
    },
    privacyFeature,
    qualityFeature,
  ],
  stepsTitle: "How to extract audio from a video",
  steps: [
    { title: "Drop your video", body: "MP4, MOV, WEBM, MKV or M4V." },
    { title: "Wait a moment", body: "The audio track is decoded locally." },
    { title: "Pick quality", body: "MP3 up to 320 kbps, or WAV." },
    { title: "Download", body: "Save the extracted audio." },
  ],
  faqs: [
    {
      question: "How do I extract audio from a video on iPhone or Android?",
      answer:
        "Open this page in Safari or Chrome, tap the drop area and choose the video from your Photos, Gallery or Files. The soundtrack is pulled out on your phone and saved as an MP3 in your Downloads.",
    },
    {
      question: "Can I keep only part of the video's audio?",
      answer:
        "Yes — drop the video into the MP3 Cutter instead, select the part you want and download just that clip as MP3 or WAV.",
    },
    {
      question: "Is there a file size limit?",
      answer:
        "There is no upload limit because nothing is uploaded, but the whole video is read into your device's memory. Videos up to a few hundred MB work well on most computers; very large files may fail on phones.",
    },
    {
      question: "Why won't my video open?",
      answer:
        "Your browser needs to understand the video's audio codec. MP4 (AAC) and WEBM (Opus) work everywhere; MKV and some MOV files only work in certain browsers. Try Chrome or Edge if a file fails.",
    },
    exportFaq,
    privacyFaq,
  ],
};

export const volumeBooster: Tool = {
  path: "/volume-booster",
  effect: "volume",
  name: "Volume Booster",
  tagline: "Make quiet MP3s louder — without harsh clipping.",
  metaTitle: "MP3 Volume Booster — Make Audio Louder Online Free",
  description:
    "Increase the volume of an MP3 or any audio file online. Boost up to +20 dB or normalize in one click, with a limiter that prevents distortion. Free, no upload.",
  keywords: [
    "mp3 volume booster",
    "volume booster",
    "increase volume of mp3",
    "increase volume of mp3 online free",
    "make audio louder",
    "make audio louder online",
    "audio volume booster online",
    "increase mp3 volume without distortion",
    "mp3 sound booster",
    "make mp3 louder",
    "normalize audio online",
  ],
  aliases: ["Audio Volume Booster", "MP3 Sound Booster", "Audio Amplifier", "Audio Normalizer"],
  badge: "Up to +20 dB with smart limiting",
  kicker: "MP3 Volume Booster",
  heading: { before: "Make quiet audio", highlight: "loud and clear" },
  intro:
    "Boost or reduce volume with a single slider, or let us normalize it for you. A soft limiter keeps peaks smooth so louder doesn't mean distorted.",
  icon: icons.speaker,
  features: [
    {
      title: "Smart limiter",
      body: "Peaks are softly limited instead of hard-clipped, so boosted audio stays clean.",
      icon: icons.speaker,
    },
    {
      title: "One-click normalize",
      body: "Raise the level as far as it can go without clipping, automatically.",
      icon: icons.sparkles,
    },
    privacyFeature,
  ],
  stepsTitle: "How to increase the volume of an MP3",
  steps: [
    { title: "Drop your file", body: "Any MP3, WAV, M4A or other audio." },
    { title: "Set the boost", body: "Drag the slider or turn on normalize." },
    { title: "Preview", body: "Compare the original and the result." },
    { title: "Download", body: "Save the louder version." },
  ],
  faqs: [
    {
      question: "How much louder can I make it?",
      answer:
        "Up to +20 dB, which is about 10× the amplitude. For most recordings +6 to +10 dB is plenty; beyond that, the limiter starts to audibly squash loud parts.",
    },
    {
      question: "How do I make audio louder without distortion?",
      answer:
        "Turn on “Normalize instead”: it raises the level only until the loudest peak reaches the maximum, so nothing clips. If you need more, boost by hand — the built-in soft limiter rounds off peaks instead of hard-clipping them, which keeps +6 to +10 dB boosts clean.",
    },
    {
      question: "What does normalize do?",
      answer:
        "Normalize finds the loudest moment in your file and raises the whole track until that peak sits just below the maximum level, so it gets as loud as possible without clipping.",
    },
    {
      question: "Can I boost the audio of a video?",
      answer:
        "You can drop an MP4 or other video here and save its soundtrack, made louder, as an MP3 or WAV. The tool exports audio only, not a new video.",
    },
    {
      question: "Can I make audio quieter too?",
      answer: "Yes — drag the slider below 0 dB (down to −12 dB) to reduce the volume.",
    },
    privacyFaq,
  ],
};

export const speedChanger: Tool = {
  path: "/change-audio-speed",
  effect: "speed",
  name: "Audio Speed Changer",
  tagline: "Speed up or slow down audio, with or without changing pitch.",
  metaTitle: "Speed Up or Slow Down Audio Without Changing Pitch",
  description:
    "Change audio speed online from 0.5× to 2×. Speed up a song or slow down audio without changing pitch, or make sped-up and slowed edits — free, no upload.",
  keywords: [
    "speed up audio",
    "slow down audio",
    "change audio speed",
    "audio speed changer",
    "change audio speed without changing pitch",
    "speed up song",
    "slow down song",
    "speed up audio online",
    "slow down audio online free",
    "sped up song maker",
    "slowed song maker",
    "nightcore maker",
  ],
  aliases: ["Change Audio Speed", "Tempo Changer", "Sped Up Song Maker", "Slowed Song Maker"],
  badge: "0.5× to 2× with pitch lock",
  heading: { before: "Speed up or slow down", highlight: "any audio" },
  intro:
    "Make podcasts faster, slow songs down to learn them, or create sped-up and slowed edits. Keep the original pitch or let it shift naturally.",
  icon: icons.forward,
  features: [
    {
      title: "Pitch lock",
      body: "Change the tempo while keeping voices and instruments at their natural pitch.",
      icon: icons.forward,
    },
    {
      title: "Sped-up & slowed edits",
      body: "Turn pitch lock off for the classic tape-style sped-up or slowed sound.",
      icon: icons.sparkles,
    },
    privacyFeature,
  ],
  stepsTitle: "How to speed up or slow down a song",
  steps: [
    { title: "Drop your file", body: "Song, podcast or voice note." },
    { title: "Set the speed", body: "Anywhere from 0.5× to 2×." },
    { title: "Pick pitch mode", body: "Keep pitch, or let it follow speed." },
    { title: "Download", body: "Preview, then save as MP3 or WAV." },
  ],
  faqs: [
    {
      question: "How do I speed up a song without changing the pitch?",
      answer:
        "Leave “Keep original pitch” on and move the speed slider — only the tempo changes, so voices and instruments stay in their original key. Switch it off and the audio plays faster or slower like a tape, so the pitch rises or falls with the speed.",
    },
    {
      question: "How do I make a sped-up or slowed version of a song?",
      answer:
        "Switch “Keep original pitch” off. Around 1.2–1.3× gives the popular sped-up sound with a higher pitch; around 0.8–0.85× gives the deeper, slowed style.",
    },
    {
      question: "Will the quality drop?",
      answer:
        "Small changes (0.8×–1.3×) sound very natural. Extreme changes with pitch lock on can introduce slight warbling — that's normal for time-stretching.",
    },
    exportFaq,
    privacyFaq,
  ],
};

export const pitchShifter: Tool = {
  path: "/pitch-shifter",
  effect: "pitch",
  name: "Pitch Shifter",
  tagline: "Change the key of a song without changing its speed.",
  metaTitle: "Pitch Changer — Change Pitch of a Song Online Free",
  description:
    "Change the pitch or key of any song online by up to 12 semitones without changing its speed. A free pitch shifter and key changer — no upload, no sign-up.",
  keywords: [
    "pitch changer",
    "pitch changer online",
    "pitch shifter online",
    "change pitch of song",
    "change pitch of song online free",
    "change key of song",
    "change key of song online free",
    "audio pitch changer",
    "key changer",
    "transpose song",
    "change pitch without changing speed",
    "pitch changer mp3",
  ],
  aliases: ["Pitch Changer", "Key Changer", "Song Transposer"],
  badge: "±12 semitones, tempo locked",
  kicker: "Online Pitch Changer",
  heading: { before: "Change the key of", highlight: "any song" },
  intro:
    "Transpose music to fit your vocal range, or tune a backing track to your instrument. The tempo stays exactly the same.",
  icon: icons.note,
  features: [
    {
      title: "Semitone precision",
      body: "Move up or down one semitone at a time, a full octave in either direction.",
      icon: icons.note,
    },
    {
      title: "Tempo stays put",
      body: "The length and rhythm are unchanged — only the key moves.",
      icon: icons.forward,
    },
    privacyFeature,
  ],
  stepsTitle: "How to change the pitch of a song",
  steps: [
    { title: "Drop your song", body: "MP3, WAV, M4A or any audio." },
    { title: "Pick semitones", body: "−12 to +12 from the original key." },
    { title: "Preview", body: "Listen before you download." },
    { title: "Download", body: "Save as MP3 or WAV." },
  ],
  faqs: [
    {
      question: "How do I change the key of a song?",
      answer:
        "Drop the song, move the semitone control and preview. A semitone is one piano key, so +2 takes a song in C up to D, −3 takes it down to A, and 12 steps is a full octave.",
    },
    {
      question: "Can I change the pitch without changing the speed?",
      answer:
        "Yes — that's exactly what this tool does. The pitch is shifted with time-stretching and resampling, so the song keeps its original length and tempo. To change both together, use the Audio Speed Changer with “Keep original pitch” off.",
    },
    {
      question: "Will changing the pitch lower the quality?",
      answer:
        "Shifts of one to three semitones sound natural. Bigger shifts are audible as processing — a voice moved far up or down starts to sound thin or robotic — so preview before you download.",
    },
    exportFaq,
    privacyFaq,
  ],
};

export const silenceRemover: Tool = {
  path: "/remove-silence",
  effect: "silence",
  name: "Silence Remover",
  tagline: "Cut long pauses out of recordings automatically.",
  metaTitle: "Silence Remover — Remove Silence from Audio Free",
  description:
    "Remove silence from audio online: cut long pauses and dead air from podcasts, lectures and voice recordings automatically, with an adjustable threshold. Free.",
  keywords: [
    "remove silence from audio",
    "remove silence from audio online free",
    "silence remover",
    "silence remover online",
    "remove pauses from audio",
    "remove silence from voice recording",
    "cut silence from mp3",
    "trim silence from audio",
    "remove dead air from audio",
    "podcast silence remover",
  ],
  aliases: ["Remove Silence from Audio", "Pause Remover", "Dead Air Remover"],
  badge: "Tighten recordings automatically",
  kicker: "Free Silence Remover",
  heading: { before: "Remove silence and", highlight: "dead air" },
  intro:
    "Tighten podcasts, lectures and voice notes by cutting out long pauses automatically. Tune the threshold, preview the result, and download.",
  icon: icons.mute,
  features: [
    {
      title: "Adjustable detection",
      body: "Set how quiet counts as silence and how long a pause must be before it's cut.",
      icon: icons.mute,
    },
    {
      title: "Natural-sounding joins",
      body: "A little breathing room is kept around each cut, with tiny crossfades to avoid clicks.",
      icon: icons.sparkles,
    },
    privacyFeature,
  ],
  stepsTitle: "How to remove silence from audio",
  steps: [
    { title: "Drop your recording", body: "Podcast, lecture or voice note." },
    { title: "Tune detection", body: "Threshold and minimum pause length." },
    { title: "Preview", body: "See how much silence was removed." },
    { title: "Download", body: "Save the tightened file." },
  ],
  faqs: [
    {
      question: "What threshold should I use?",
      answer:
        "Start with −45 dB. If background noise means nothing is removed, raise it towards −35 dB. If quiet words are being cut, lower it towards −55 dB.",
    },
    {
      question: "Will it cut the gaps between words?",
      answer:
        "Only pauses longer than the minimum you choose (0.6 s by default) are removed, and a short padding is kept on each side, so normal speech rhythm stays intact.",
    },
    exportFaq,
    privacyFaq,
  ],
};

export const fadeTool: Tool = {
  path: "/fade-in-fade-out",
  effect: "fade",
  name: "Fade In & Fade Out",
  tagline: "Add smooth fade in and fade out to any track.",
  metaTitle: "Fade In Fade Out Audio Online — Add Fades to MP3",
  description:
    "Add a fade in and fade out to any MP3 or song online, up to 20 seconds each, so it starts and ends smoothly. Free audio fader — no upload, no sign-up.",
  keywords: [
    "fade in fade out audio online",
    "fade in fade out",
    "add fade to mp3",
    "add fade out to mp3 online",
    "add fade in to mp3 online",
    "fade out audio online free",
    "fade in audio online",
    "fade out song",
    "fade in fade out audio editor",
    "mp3 fader",
  ],
  aliases: ["Audio Fader", "MP3 Fader", "Fade Out Song Tool"],
  badge: "Up to 20-second fades",
  kicker: "Fade In & Fade Out Audio",
  heading: { before: "Add smooth fades to", highlight: "any track" },
  intro:
    "Ease your audio in and out instead of starting or stopping abruptly — ideal for ringtones, intros, background music and mixes.",
  icon: icons.trend,
  features: [
    {
      title: "Long, smooth fades",
      body: "Fade in and out independently, from 0 up to 20 seconds each.",
      icon: icons.trend,
    },
    privacyFeature,
    qualityFeature,
  ],
  stepsTitle: "How to fade in and fade out a song",
  steps: [
    { title: "Drop your file", body: "MP3, WAV, M4A or other audio." },
    { title: "Set the fades", body: "Choose fade in and fade out length." },
    { title: "Pick a format", body: "MP3 or WAV." },
    { title: "Download", body: "Save your faded track." },
  ],
  faqs: [
    {
      question: "How do I fade out the end of a song?",
      answer:
        "Set the fade in to 0 and the fade out to the length you want — 3–5 seconds is typical for music — then download. Only the last few seconds get gradually quieter; the rest of the song is untouched.",
    },
    {
      question: "How long should a fade be?",
      answer:
        "1–3 seconds sounds natural for most music; 5–10 seconds gives a slow, cinematic fade-out. Ringtones usually work best with a short 1-second fade in.",
    },
    {
      question: "Can I fade only part of the song?",
      answer:
        "Fades apply to the start and end of the file. To fade a specific section, cut it first with the MP3 Cutter, which also has fade controls.",
    },
    exportFaq,
    privacyFaq,
  ],
};

export const reverseAudio: Tool = {
  path: "/reverse-audio",
  effect: "reverse",
  name: "Reverse Audio",
  tagline: "Play any song or voice clip backwards.",
  metaTitle: "Reverse Audio Online — Play a Song Backwards Free",
  description:
    "Reverse audio online and play any song, voice note or sound backwards. Preview instantly, then download MP3 or WAV — a free audio reverser with no upload.",
  keywords: [
    "reverse audio",
    "reverse audio online",
    "reverse song",
    "reverse song online",
    "play song backwards",
    "play audio backwards online",
    "audio reverser",
    "audio reverser online free",
    "reverse mp3",
    "reverse voice recording",
    "reverse audio challenge",
  ],
  aliases: ["Audio Reverser", "Song Reverser", "Backwards Audio Player"],
  badge: "Instant reverse, no upload",
  kicker: "Free Audio Reverser",
  heading: { before: "Play any audio", highlight: "backwards" },
  intro:
    "Uncover hidden messages, create reverse-reverb effects, or just have fun with your voice. Drop a file and hear it backwards in a second.",
  icon: icons.uturn,
  features: [
    {
      title: "Instant preview",
      body: "Hear the reversed result right away before you download.",
      icon: icons.uturn,
    },
    privacyFeature,
    qualityFeature,
  ],
  stepsTitle: "How to reverse audio",
  steps: [
    { title: "Drop your file", body: "Any song, voice note or sound." },
    { title: "Preview", body: "Hear it backwards instantly." },
    { title: "Pick a format", body: "MP3 or WAV." },
    { title: "Download", body: "Save the reversed audio." },
  ],
  faqs: [
    {
      question: "Can I reverse only part of a song?",
      answer: "Cut the part you want with the MP3 Cutter first, then reverse that clip here.",
    },
    {
      question: "How do I do the reverse singing challenge?",
      answer:
        "Reverse a short clip of a song here and learn to sing what you hear. Record yourself singing it with the Voice Recorder, download the take, then reverse it here too — your backwards singing comes out forwards.",
    },
    exportFaq,
    privacyFaq,
  ],
};

export const voiceRecorder: Tool = {
  path: "/voice-recorder",
  name: "Voice Recorder",
  tagline: "Record your voice in the browser and save it as MP3.",
  metaTitle: "Online Voice Recorder — Record Audio to MP3 Free",
  description:
    "Record your voice online and download it as MP3 or WAV. Built-in noise suppression, a Music mode for singing, pause and resume — free, no sign-up.",
  keywords: [
    "online voice recorder",
    "voice recorder online free",
    "voice recorder online free mp3",
    "record audio online",
    "record audio online and download",
    "online audio recorder",
    "online mic recorder",
    "voice recorder online with noise cancellation",
    "voice recorder online for singing",
    "record voice online free",
    "mp3 voice recorder",
  ],
  aliases: ["Online Audio Recorder", "Mic Recorder", "MP3 Voice Recorder"],
  badge: "Recordings stay on your device",
  kicker: "Free Online Voice Recorder",
  heading: { before: "Record your voice,", highlight: "save as MP3" },
  intro:
    "Click the mic, speak, and download a clean MP3 or WAV. No app to install, and your recording is never uploaded.",
  icon: icons.mic,
  features: [
    {
      title: "Live level meter",
      body: "See your input level while you record so you know the mic is working.",
      icon: icons.mic,
    },
    privacyFeature,
    qualityFeature,
  ],
  stepsTitle: "How to record audio on a laptop or phone",
  steps: [
    { title: "Click the mic", body: "Allow microphone access when asked." },
    { title: "Record", body: "Speak, sing or play — watch the meter." },
    { title: "Stop & listen", body: "Play back your recording." },
    { title: "Download", body: "Save as MP3 or WAV." },
  ],
  faqs: [
    {
      question: "Why isn't my microphone working?",
      answer:
        "Your browser asks for permission the first time. If you blocked it, click the camera/mic icon in the address bar, allow the microphone, and reload the page.",
    },
    {
      question: "Does it reduce background noise?",
      answer:
        "Yes. By default the browser's noise suppression, echo cancellation and automatic volume are on, which suits speech. For singing or instruments, switch on Music mode — it turns them off so the recording keeps its full sound.",
    },
    {
      question: "How do I record audio on a laptop?",
      answer:
        "Open this page in Chrome, Edge, Firefox or Safari on Windows, Mac or Linux, click the mic, allow access and start talking. Your laptop's built-in microphone works, and so does a headset or USB mic.",
    },
    {
      question: "Is there a time limit?",
      answer: "No fixed limit — recordings are held in your browser's memory, so very long sessions depend on your device.",
    },
    exportFaq,
    privacyFaq,
  ],
};

export const addAudioToSong: Tool = {
  path: "/add-audio-to-song",
  name: "Add Audio to Song",
  tagline: "Insert a clip, voice-over or sound effect anywhere in a song.",
  metaTitle: "Add Audio to a Song Online — Voice & Sound Effects",
  description:
    "Add audio to a song online: insert a clip in the middle, or mix a voice-over or sound effect on top at the exact second, with optional ducking. Free, no upload.",
  keywords: [
    "add audio to song",
    "add audio to song online",
    "insert audio into mp3",
    "add voice to song",
    "add voiceover to song",
    "add sound effects to audio online free",
    "add sound effect to song",
    "mix two songs together online free",
    "overlay audio online",
    "mix two audio files",
  ],
  aliases: ["Audio Inserter", "Voice-over Mixer", "Sound Effect Adder"],
  badge: "Insert or overlay at any second",
  heading: { before: "Add audio into", highlight: "the middle of any song" },
  intro:
    "Pick the exact spot on the waveform, drop in your clip, and choose whether the song pauses for it or it plays on top. Preview the edit, then download.",
  icon: icons.plus,
  features: [
    {
      title: "Insert or mix on top",
      body: "Splice the clip in so the song resumes after it, or overlay it like a voice-over.",
      icon: icons.plus,
    },
    {
      title: "Auto-ducking",
      body: "When mixing on top, the song dips smoothly so your voice or effect stays clear.",
      icon: icons.speaker,
    },
    privacyFeature,
  ],
  stepsTitle: "How to add audio to a song",
  steps: [
    { title: "Drop the song", body: "MP3, WAV, M4A or any audio." },
    { title: "Pick the spot", body: "Click the waveform or nudge to the exact second." },
    { title: "Add your clip", body: "Choose insert or mix on top, set its volume." },
    { title: "Preview & download", body: "Hear the edit, then save as MP3 or WAV." },
  ],
  faqs: [
    {
      question: "What's the difference between Insert and Mix on top?",
      answer:
        "Insert splits the song at your chosen point, plays your clip, then continues the song — the result gets longer. Mix on top plays your clip over the song at that point, like a voice-over or sound effect, so the length stays the same (unless the clip runs past the end).",
    },
    {
      question: "How do I add my voice to a song?",
      answer:
        "Drop the song, pick the spot on its waveform, add your voice recording as the clip and choose Mix on top. “Lower the song underneath” dips the music by 10 dB while your clip plays, so your voice stays clear. Need a recording first? Make one with the Voice Recorder.",
    },
    {
      question: "Can I mix two songs together?",
      answer:
        "Yes — choose Mix on top and switch off “Lower the song underneath”, and the second track plays over the first from the point you pick. To blend one song into the next instead, use the Audio Joiner's crossfade.",
    },
    {
      question: "How do I choose the exact position?",
      answer:
        "Click anywhere on the waveform, drag the pink marker, or use the ±0.1s, ±1s and ±5s buttons to fine-tune. “Hear 3s before the point” plays the lead-up so you can check the timing.",
    },
    {
      question: "Can I add only part of a clip?",
      answer:
        "Trim the clip to the part you want with the MP3 Cutter first, then add the trimmed file here.",
    },
    privacyFaq,
  ],
};

export const autoEnhance: Tool = {
  path: "/auto-enhance",
  name: "Auto Enhance",
  tagline: "Turn a home recording into a finished, radio-ready song.",
  metaTitle: "Audio Enhancer Online — Make Vocals Sound Better",
  description:
    "Enhance audio quality online. It measures your recording, quiets noisy gaps, balances tone and loudness, and gives vocals a polished, finished sound.",
  // No "AI" phrasing: the enhancer is measured DSP, and saying otherwise would mislead
  keywords: [
    "audio enhancer",
    "audio enhancer online free",
    "enhance audio quality",
    "improve audio quality online",
    "make vocals sound better",
    "make voice sound better",
    "improve vocal recording",
    "online audio mastering",
    "master a song online",
    "clean up vocal recording",
    "make my voice sound professional",
  ],
  aliases: ["Audio Enhancer", "Vocal Enhancer", "Online Audio Mastering"],
  badge: "Premium · analysed on your device",
  kicker: "Automatic Audio Enhancer",
  heading: { before: "Make your recording", highlight: "sound like a record" },
  intro:
    "Drop in a song you sang over a backing track. We measure the loudness, dynamics, tonal balance, noise floor and sibilance, build a mastering chain for that specific recording, then finish it the way a playback vocal is finished — saturated, doubled and sitting in a plate room. Every decision is shown to you.",
  icon: icons.wand,
  features: [
    {
      title: "Measured, not guessed",
      body: "Gated LUFS loudness, crest factor, spectral balance and a noise floor estimate decide every move.",
      icon: icons.trend,
    },
    {
      title: "The playback finish",
      body: "Correction alone cannot make a phone take sound like a record — production does. Harmonic warmth, top-end sheen, a wide stereo double and a plate room put your voice in a song instead of a bedroom.",
      icon: icons.mic,
    },
    privacyFeature,
  ],
  stepsTitle: "How to enhance audio quality",
  steps: [
    { title: "Drop your recording", body: "MP3, WAV, M4A, FLAC — vocal, instrumental or a full mix." },
    { title: "Read the analysis", body: "See the loudness, tonal balance and what we found." },
    { title: "Preview the result", body: "A/B the before and after, and adjust the strength." },
    { title: "Download the master", body: "Export as 320 kbps MP3 or lossless WAV." },
  ],
  faqs: [
    {
      question: "What does auto-enhance actually change?",
      answer:
        "Only what the measurements call for. It can remove DC offset and sub-sonic rumble, pull down a noisy background, correct the tonal balance with gentle EQ, de-ess a harsh vocal, even out the dynamics, widen an unusually narrow stereo image, and bring the track to a target loudness through a look-ahead limiter. Every step is listed on screen with the reason it ran — and steps that aren't needed are skipped and reported as skipped.",
    },
    {
      question: "I recorded myself singing over a backing track — will it work?",
      answer:
        "That's what it's tuned for. The analysis looks for syllable-paced energy in the vocal range plus sustained backing underneath, and when it finds both it protects the voice: de-essing instead of a blanket treble cut, a presence lift around 2.6 kHz so the words sit in front, and mid/side widening that leaves the centred vocal untouched.",
    },
    {
      question: "Can it fix a bad recording?",
      answer:
        "It can make a decent recording noticeably better. It can't undo clipping that was recorded in, restore frequencies a low-bitrate file never had, or separate a vocal from a backing track. Where the source limits what's possible, the analysis says so rather than quietly boosting hiss.",
    },
    {
      question: "What's free and what's premium?",
      answer:
        "The full analysis and a 30-second enhanced preview are free. Premium unlocks full-length exports, 320 kbps MP3 and lossless WAV, and manual control over each enhancement module.",
    },
    privacyFaq,
  ],
};

/*
 * One-format landing pages. Each exact pair ("m4a to mp3", "wav to mp3"…) is
 * its own large family of searches, and a page about that one conversion
 * answers it better than the general converter can. They run the same
 * converter, so each page earns its place with advice specific to its format.
 */

export const m4aToMp3: Tool = {
  path: "/m4a-to-mp3",
  effect: "convert",
  group: "conversion",
  parent: "/audio-converter",
  name: "M4A to MP3",
  tagline: "Convert iPhone voice memos and M4A songs to MP3.",
  metaTitle: "M4A to MP3 Converter — Online, Free, No Upload",
  description:
    "Convert M4A to MP3 online in seconds — iPhone voice memos, AAC songs and audiobooks. Choose up to 320 kbps; free, private, with no upload and no sign-up.",
  keywords: [
    "m4a to mp3",
    "m4a to mp3 converter",
    "convert m4a to mp3",
    "m4a to mp3 converter online free",
    "m4a to mp3 online",
    "iphone voice memo to mp3",
    "convert voice memo to mp3",
    "m4a to mp3 320kbps",
    "m4b to mp3",
    "aac to mp3",
  ],
  aliases: ["M4A to MP3 Converter", "Voice Memo to MP3 Converter", "M4B to MP3 Converter"],
  badge: "M4A in, MP3 out — no upload",
  kicker: "Free M4A to MP3 Converter",
  dropLabel: "Drop your M4A file here",
  heading: { before: "Convert M4A to MP3", highlight: "in seconds" },
  intro:
    "M4A is the AAC format Apple uses for iPhone voice memos, iTunes songs and audiobooks. Drop one in and get an MP3 that plays on every phone, car stereo and editing app — converted on your device, never uploaded.",
  icon: icons.convert,
  features: [
    {
      title: "Voice memos, songs, audiobooks",
      body: "iPhone voice memos, iTunes Store purchases, AAC exports and M4B audiobooks all convert, as long as they aren't copy-protected.",
      icon: icons.phone,
    },
    privacyFeature,
    qualityFeature,
  ],
  stepsTitle: "How to convert M4A to MP3",
  steps: [
    { title: "Drop your M4A", body: "A voice memo, song or audiobook (.m4a, .m4b or .aac)." },
    { title: "Keep MP3 selected", body: "Or choose WAV for a lossless copy." },
    { title: "Choose quality", body: "192 kbps for music; 128 kbps is plenty for voice." },
    { title: "Download", body: "Click Convert & Download — the MP3 saves instantly." },
  ],
  faqs: [
    {
      question: "Why convert M4A to MP3?",
      answer:
        "M4A plays on Apple devices and most modern apps, but some car stereos, older MP3 players, Windows tools and upload forms only accept MP3. Converting makes the file play everywhere.",
    },
    {
      question: "How do I convert an iPhone voice memo to MP3?",
      answer:
        "In Voice Memos, tap the recording's ••• button, choose Share → Save to Files, then open this page in Safari, tap the drop area and pick the memo from Files. Download the MP3 when it's done.",
    },
    {
      question: "What bitrate should I choose?",
      answer:
        "Match the original: most M4A songs are 256 kbps AAC, so a 256 or 320 kbps MP3 keeps them sounding the same. Voice memos are speech, so 128 kbps is plenty. A higher bitrate than the source can't add detail that isn't there.",
    },
    {
      question: "Why won't my M4A file open?",
      answer:
        "Songs downloaded from Apple Music are copy-protected, so no converter can open them. M4A files encoded with Apple Lossless (ALAC) only open in Safari — try Safari, or export the file as AAC first.",
    },
    privacyFaq,
  ],
};

export const wavToMp3: Tool = {
  path: "/wav-to-mp3",
  effect: "convert",
  group: "conversion",
  parent: "/audio-converter",
  name: "WAV to MP3",
  tagline: "Shrink big WAV recordings into MP3s up to 320 kbps.",
  metaTitle: "WAV to MP3 Converter — Online, Free, No Upload",
  description:
    "Convert WAV to MP3 online and make the file up to 11× smaller. Choose 128–320 kbps; 24-bit and high-res WAVs work too — free, no upload, no sign-up.",
  keywords: [
    "wav to mp3",
    "wav to mp3 converter",
    "convert wav to mp3",
    "wav to mp3 converter online free",
    "wav to mp3 320kbps",
    "wav to mp3 online",
    "wav to mp3 high quality",
    "compress wav file",
    "reduce wav file size",
    "wave to mp3",
  ],
  aliases: ["WAV to MP3 Converter", "WAV Compressor"],
  badge: "Up to 11× smaller files",
  kicker: "Free WAV to MP3 Converter",
  dropLabel: "Drop your WAV file here",
  heading: { before: "Convert WAV to MP3,", highlight: "keep the sound" },
  intro:
    "WAV files are uncompressed, so a three-minute song takes about 30 MB. As an MP3 it shrinks to a size you can email or upload, with no audible difference at 256–320 kbps. Everything happens in your browser.",
  icon: icons.convert,
  features: [
    {
      title: "Much smaller files",
      body: "A CD-quality WAV runs at 1,411 kbps. As a 320 kbps MP3 it's about 4× smaller, and at 128 kbps about 11× smaller.",
      icon: icons.convert,
    },
    {
      title: "Any WAV",
      body: "16-bit, 24-bit and 32-bit float, mono or stereo. High-res files are converted to MP3's highest rates, and surround mixes are folded down to stereo.",
      icon: icons.sparkles,
    },
    privacyFeature,
  ],
  stepsTitle: "How to convert WAV to MP3",
  steps: [
    { title: "Drop your WAV", body: "Any .wav file — from a recorder, a DAW or a CD rip." },
    { title: "Keep MP3 selected", body: "It's chosen by default." },
    { title: "Pick a bitrate", body: "320 kbps for music, 128 kbps for speech." },
    { title: "Download", body: "Click Convert & Download." },
  ],
  faqs: [
    {
      question: "Will converting WAV to MP3 lose quality?",
      answer:
        "MP3 removes detail you're unlikely to hear. At 320 kbps — the highest MP3 quality — very few listeners can tell it from the WAV; at 128 kbps, cymbals and reverb can sound slightly smeared. Keep the original WAV if you'll edit or master it later.",
    },
    {
      question: "How much smaller will the MP3 be?",
      answer:
        "Compared with a CD-quality WAV, about 4× smaller at 320 kbps, 7× at 192 kbps and 11× at 128 kbps — so a 50 MB WAV becomes roughly 11 MB, 7 MB or 4.5 MB.",
    },
    {
      question: "Can I convert 24-bit or 96 kHz WAV files?",
      answer:
        "Yes. They're converted to 44.1 or 48 kHz — the highest rates MP3 supports — and the 24-bit detail is kept right up to the final encode. Keep the WAV if you need the high-resolution original.",
    },
    {
      question: "Can I convert MP3 back to WAV?",
      answer:
        "Yes — use the Audio Converter and choose WAV. It won't restore detail the MP3 already removed, but it gives you an uncompressed file for editors that need WAV.",
    },
    privacyFaq,
  ],
};

export const flacToMp3: Tool = {
  path: "/flac-to-mp3",
  effect: "convert",
  group: "conversion",
  parent: "/audio-converter",
  name: "FLAC to MP3",
  tagline: "Convert lossless FLAC music to MP3 for any player.",
  metaTitle: "FLAC to MP3 Converter — Online, Free, No Upload",
  description:
    "Convert FLAC to MP3 online at up to 320 kbps, so lossless music plays on every phone, car stereo and player. Hi-res FLAC works too — free, no upload.",
  keywords: [
    "flac to mp3",
    "flac to mp3 converter",
    "convert flac to mp3",
    "flac to mp3 converter online free",
    "flac to mp3 320kbps",
    "flac to mp3 without losing quality",
    "flac to mp3 online",
    "flac to mp3 converter free no limit",
    "hi-res flac to mp3",
    "flac to wav",
  ],
  aliases: ["FLAC to MP3 Converter", "FLAC Converter"],
  badge: "Lossless in, 320 kbps out",
  kicker: "Free FLAC to MP3 Converter",
  dropLabel: "Drop your FLAC file here",
  heading: { before: "Turn FLAC into", highlight: "MP3 that plays anywhere" },
  intro:
    "FLAC keeps every bit of the original recording, but the files are large and many car stereos, phones and apps can't play them. Convert to a 320 kbps MP3 for everyday listening — no limits, no upload, processed in your browser.",
  icon: icons.convert,
  features: [
    {
      title: "No limits",
      body: "Convert as many FLAC files as you like, as long as your device's memory can hold them — there's no daily cap and no size limit.",
      icon: icons.bolt,
    },
    {
      title: "Hi-res ready",
      body: "24-bit and 96 kHz FLAC files open fine and are converted to MP3's 44.1 or 48 kHz.",
      icon: icons.sparkles,
    },
    privacyFeature,
  ],
  stepsTitle: "How to convert FLAC to MP3",
  steps: [
    { title: "Drop your FLAC", body: "Any .flac track, including hi-res." },
    { title: "Choose MP3", body: "Or WAV, for an uncompressed copy." },
    { title: "Pick 320 kbps", body: "The closest MP3 gets to lossless." },
    { title: "Download", body: "Click Convert & Download." },
  ],
  faqs: [
    {
      question: "Can I convert FLAC to MP3 without losing quality?",
      answer:
        "Not strictly: FLAC is lossless and MP3 isn't, so some detail is always removed. At 320 kbps the difference is inaudible to almost everyone, which is why it's the setting to use. Keep your FLAC files as the master copies.",
    },
    {
      question: "Are song tags and album art copied?",
      answer:
        "No. The MP3 contains the audio only — the title, artist and cover art from the FLAC aren't carried over, so add them afterwards in your music app or a tag editor if you need them.",
    },
    {
      question: "How much smaller is the MP3?",
      answer:
        "FLAC stores the full recording, typically 700–1,000 kbps for CD-quality music, against 320 kbps for the best MP3. Expect the MP3 to be about a third of the FLAC's size, or smaller at lower bitrates.",
    },
    {
      question: "Which browsers can open FLAC files?",
      answer: "All current versions of Chrome, Edge, Firefox and Safari decode FLAC, on computers and phones.",
    },
    privacyFaq,
  ],
};

export const opusToMp3: Tool = {
  path: "/opus-to-mp3",
  effect: "convert",
  group: "conversion",
  parent: "/audio-converter",
  name: "Opus to MP3",
  tagline: "Convert WhatsApp and Telegram voice notes to MP3.",
  metaTitle: "Opus to MP3 — Convert WhatsApp Voice Notes Free",
  description:
    "Convert Opus and OGG files to MP3 online — WhatsApp voice notes, Telegram voice messages and more — so they play anywhere. Free, private, no upload.",
  keywords: [
    "opus to mp3",
    "opus to mp3 converter",
    "convert opus to mp3",
    "opus to mp3 converter online free",
    "whatsapp voice note to mp3",
    "whatsapp audio to mp3",
    "convert whatsapp audio to mp3",
    "telegram voice message to mp3",
    "ogg to mp3",
    "opus file converter",
  ],
  aliases: ["Opus to MP3 Converter", "WhatsApp Audio to MP3 Converter", "OGG to MP3 Converter"],
  badge: "Voice notes, converted privately",
  kicker: "Free Opus to MP3 Converter",
  dropLabel: "Drop your Opus or OGG file here",
  heading: { before: "Turn voice notes into", highlight: "MP3s that play anywhere" },
  intro:
    "WhatsApp and Telegram save voice messages as Opus audio (.opus or .ogg), which many players, car stereos and editors won't open. Convert them to MP3 here — the conversation stays private, because nothing is uploaded.",
  icon: icons.convert,
  features: [
    {
      title: "Made for voice notes",
      body: "Voice messages are small, mono recordings; they become compact MP3s that keep every word clear.",
      icon: icons.mic,
    },
    privacyFeature,
    freeFeature,
  ],
  stepsTitle: "How to convert Opus to MP3",
  steps: [
    { title: "Save the voice note", body: "Share it from WhatsApp or Telegram to your files." },
    { title: "Drop it here", body: ".opus, .ogg and .oga files all work." },
    { title: "Choose quality", body: "128 kbps is plenty for speech." },
    { title: "Download", body: "Click Convert & Download." },
  ],
  faqs: [
    {
      question: "How do I convert a WhatsApp voice note to MP3?",
      answer:
        "In WhatsApp, long-press the voice note and tap Share (on iPhone, choose Save to Files). On Android, voice notes are also kept in WhatsApp's “WhatsApp Voice Notes” media folder. Drop the .opus file here and download the MP3.",
    },
    {
      question: "Which browsers can open Opus files?",
      answer:
        "Chrome, Edge and Firefox on every platform, and Safari 17 or later. On an older iPhone, update iOS; on an older Mac, use Chrome or Firefox.",
    },
    {
      question: "What bitrate should I use for voice notes?",
      answer:
        "128 kbps is more than enough. Voice notes are recorded at low quality to begin with, so a higher bitrate only makes the file bigger without making speech any clearer.",
    },
    {
      question: "Can I convert OGG Vorbis files too?",
      answer: "Yes. .ogg and .oga files with Vorbis or Opus audio convert the same way, in browsers that can decode them.",
    },
    privacyFaq,
  ],
};

export const mp4ToMp3: Tool = {
  path: "/mp4-to-mp3",
  effect: "video-to-mp3",
  group: "conversion",
  parent: "/video-to-mp3",
  name: "MP4 to MP3",
  tagline: "Convert MP4 videos to MP3 audio in seconds.",
  metaTitle: "MP4 to MP3 Converter — Online, Free, No Upload",
  description:
    "Convert MP4 to MP3 online: pull the soundtrack out of any MP4 — screen recordings, lectures, phone videos — and save it at up to 320 kbps. Free, no upload.",
  keywords: [
    "mp4 to mp3",
    "mp4 to mp3 converter",
    "convert mp4 to mp3",
    "mp4 to mp3 converter online free",
    "mp4 to mp3 online",
    "extract audio from mp4",
    "mp4 to mp3 320kbps",
    "mp4 to audio",
    "m4v to mp3",
    "mp4 to mp3 converter for pc",
  ],
  aliases: ["MP4 to MP3 Converter", "MP4 Audio Extractor"],
  badge: "Your video never leaves your device",
  kicker: "Free MP4 to MP3 Converter",
  dropLabel: "Drop your MP4 video here",
  heading: { before: "Convert MP4 to MP3,", highlight: "right in your browser" },
  intro:
    "Drop an MP4 and get just its audio as an MP3 — a lecture to listen to on the go, a song from your own phone video, or the voice track of a screen recording. The video is read on your device and never uploaded.",
  icon: icons.video,
  features: [
    {
      title: "No upload, no waiting",
      body: "Big videos don't crawl up to a server first — the soundtrack is pulled out locally, as fast as your device can decode it.",
      icon: icons.video,
    },
    {
      title: "Same audio quality",
      body: "MP4 soundtracks are usually AAC at 128–256 kbps. Save at 256 or 320 kbps MP3 to keep that quality, or as lossless WAV.",
      icon: icons.sparkles,
    },
    {
      title: "Works on phones",
      body: "Pick a video straight from your iPhone or Android gallery in Safari or Chrome.",
      icon: icons.phone,
    },
  ],
  stepsTitle: "How to convert MP4 to MP3",
  steps: [
    { title: "Drop your MP4", body: "Or an M4V, MOV or WEBM video." },
    { title: "Wait a moment", body: "The soundtrack is decoded on your device." },
    { title: "Pick quality", body: "MP3 up to 320 kbps, or WAV." },
    { title: "Download", body: "Click Extract & Download." },
  ],
  faqs: [
    {
      question: "How do I convert MP4 to MP3 on my phone?",
      answer:
        "Open this page in Safari (iPhone) or Chrome (Android), tap the drop area and choose the video from your Photos, Gallery or Files. The MP3 saves to your Downloads.",
    },
    {
      question: "Is there a size limit for MP4 files?",
      answer:
        "Nothing is uploaded, so there's no upload limit — but the whole video is read into your device's memory. Videos of a few hundred MB work on most computers; very large files may fail on phones.",
    },
    {
      question: "Can I convert only part of the video?",
      answer: "Yes — drop the MP4 into the MP3 Cutter instead, select the part you want and download just that part as an MP3.",
    },
    {
      question: "Why won't my MP4 convert?",
      answer:
        "A video with no soundtrack — some screen recordings and muted clips — has nothing to extract. Otherwise its audio codec may not be supported by your browser; MP4s with AAC audio, the usual kind, work everywhere.",
    },
    privacyFaq,
  ],
};

/*
 * The cutter in Hindi. Indian searches are mostly Hinglish in Latin script
 * ("song cut kaise kare", "gana cut karne wala app") with some Devanagari, so
 * the title and description carry both. The editor itself stays in English.
 */
export const hindiCutter: Tool = {
  path: "/hi",
  group: "translation",
  language: "hi",
  languages: { en: "/", hi: "/hi" },
  name: "MP3 Cutter in Hindi",
  tagline: "Song cut kaise kare? Cut any song free, right in your browser.",
  metaTitle: "Song Cut Kaise Kare — गाना कट करने वाला फ्री टूल",
  description:
    "Gana cut karne wala app nahi chahiye: गाने या MP3 का कोई भी हिस्सा फ्री में कट करें, बीच से हटाएं या रिंगटोन बनाएं। आपकी फ़ाइल कहीं अपलोड नहीं होती।",
  keywords: [
    "song cut kaise kare",
    "gana cut karne wala",
    "gana cut karne wala app",
    "mp3 song cut kaise kare",
    "song ko bich se cut kaise kare",
    "audio cut kaise kare",
    "ringtone kaise banaye",
    "गाना कट करने वाला ऐप",
    "mp3 cutter hindi",
    "online song cutter",
  ],
  aliases: ["गाना कट करने वाला टूल", "Song Cutter", "MP3 Cutter Hindi"],
  badge: "100% आपके ब्राउज़र में",
  kicker: "गाना कट करने वाला फ्री टूल",
  heading: { before: "कोई भी गाना", highlight: "सेकंडों में कट करें" },
  intro:
    "गाने का पसंदीदा हिस्सा रखें, बीच का हिस्सा हटाएं या वीडियो से ऑडियो काटें। बिल्कुल फ्री — कोई ऐप नहीं, कोई साइन-अप नहीं, और आपकी फ़ाइल कहीं अपलोड नहीं होती।",
  icon: icons.scissors,
  features: [
    {
      title: "पूरी तरह प्राइवेट",
      body: "कटिंग और डाउनलोड, सब कुछ आपके ब्राउज़र में ही होता है। आपकी फ़ाइल किसी सर्वर पर नहीं जाती।",
      icon: icons.lock,
    },
    {
      title: "रखें या बीच से हटाएं",
      body: "चुना हुआ हिस्सा डाउनलोड करें, या उसे गाने के बीच से हटाकर बाकी गाना जोड़ दें। MP3 (320 kbps तक) या WAV में।",
      icon: icons.sparkles,
    },
    {
      title: "फ्री और तुरंत",
      body: "कोई साइन-अप नहीं, कोई वॉटरमार्क नहीं। फ़ाइल डालें और काम शुरू करें।",
      icon: icons.bolt,
    },
  ],
  stepsTitle: "Song cut kaise kare: 4 आसान स्टेप",
  steps: [
    { title: "फ़ाइल चुनें", body: "MP3, WAV, M4A या कोई वीडियो — फ़ोन या कंप्यूटर से।" },
    { title: "हिस्सा चुनें", body: "हैंडल खींचें, सही समय टाइप करें या TikTok 15s जैसा प्रीसेट चुनें।" },
    { title: "रखें या हटाएं", body: "चुना हुआ हिस्सा रखें, या “Cut it out” से उसे गाने के बीच से हटा दें।" },
    { title: "डाउनलोड करें", body: "एक क्लिक में MP3 या WAV में सेव करें।" },
  ],
  faqs: [
    {
      question: "Song cut kaise kare?",
      answer:
        "ऊपर दिए बॉक्स में गाने की फ़ाइल डालें, हैंडल खींचकर वह हिस्सा चुनें जो आपको चाहिए और “Cut & Download” दबाएं। कटा हुआ गाना तुरंत MP3 में डाउनलोड हो जाता है।",
    },
    {
      question: "गाने को बीच से कैसे काटें?",
      answer:
        "जो हिस्सा हटाना है उसे चुनें, फिर “Cut it out” पर टैप करें और डाउनलोड करें। वह हिस्सा हट जाता है और बाकी गाना बिना किसी झटके के आपस में जुड़ जाता है। “Preview the cut” से पहले सुनकर देख भी सकते हैं।",
    },
    {
      question: "क्या गाना कट करने के लिए कोई ऐप डाउनलोड करना होगा?",
      answer:
        "नहीं। MP3 Cut Karo सीधे Chrome या Safari में चलता है — Android, iPhone, Windows और Mac, सब पर। कोई ऐप इंस्टॉल नहीं करना पड़ता।",
    },
    {
      question: "Ringtone kaise banaye?",
      answer:
        "हमारे Ringtone Maker में गाना डालें — लगभग 30 सेकंड का हिस्सा फ़ेड के साथ पहले से चुना रहता है। उसे अपने पसंदीदा हिस्से पर खिसकाएं और MP3 डाउनलोड करें। Android पर Settings → Sound → Ringtone में फ़ाइल चुनें; iPhone (iOS 26 या नया) पर फ़ाइल को Files ऐप में खोलकर Share → Use as Ringtone दबाएं।",
    },
    {
      question: "क्या गाने की क्वालिटी खराब होगी?",
      answer:
        "सेव करते समय गाना दोबारा एनकोड होता है, इसलिए 320 kbps चुनें — यह MP3 की सबसे अच्छी क्वालिटी है — या बिना किसी नुकसान के WAV चुनें। ज़्यादातर लोगों को 192 kbps और ओरिजिनल में कोई फ़र्क सुनाई नहीं देता।",
    },
    {
      question: "क्या यह मोबाइल पर काम करता है?",
      answer:
        "हाँ। Android फ़ोन पर Chrome में और iPhone पर Safari में यह पेज खोलें, फ़ाइल चुनें, “Start at playhead” और “End at playhead” बटन से सही जगह पर कट करें और डाउनलोड करें।",
    },
    {
      question: "क्या मेरी फ़ाइल अपलोड होती है?",
      answer: "नहीं। आपकी फ़ाइल आपके डिवाइस पर ब्राउज़र के अंदर ही प्रोसेस होती है और कभी किसी सर्वर पर नहीं भेजी जाती।",
    },
  ],
};

export const tools: Tool[] = [
  mp3Cutter,
  autoEnhance,
  audioConverter,
  videoToMp3,
  audioJoiner,
  addAudioToSong,
  ringtoneMaker,
  volumeBooster,
  speedChanger,
  pitchShifter,
  silenceRemover,
  fadeTool,
  reverseAudio,
  voiceRecorder,
  m4aToMp3,
  wavToMp3,
  flacToMp3,
  opusToMp3,
  mp4ToMp3,
  hindiCutter,
];

export const groupOf = (tool: Tool): ToolGroup => tool.group ?? "tool";

/** The tools shown in grids, menus and "more tools" lists */
export const mainTools = tools.filter((tool) => groupOf(tool) === "tool");

/** One-format landing pages, linked as "Popular conversions" */
export const conversionTools = tools.filter((tool) => groupOf(tool) === "conversion");

export const getToolBySlug = (slug: string): Tool | undefined =>
  tools.find((tool) => tool.path === `/${slug}`);

export const getToolByPath = (path: string): Tool | undefined => tools.find((tool) => tool.path === path);
