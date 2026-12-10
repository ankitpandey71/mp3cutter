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

export interface Tool {
  /** Route path, "/" for the home cutter */
  path: string;
  /** Set for tools served by the shared AudioProcessor via app/[tool] */
  effect?: EffectId;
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
      question: "Is SnipAudio really free?",
      answer:
        "Yes. Cutting, fading and exporting are completely free, with no watermark, no sign-up or login, and no limit on the number of files.",
    },
    privacyFaq,
    formatsFaq,
    {
      question: "How do I cut out the middle of a song?",
      answer:
        "Select the part you want to remove, switch the selection to “Cut it out”, and download. SnipAudio deletes the highlighted section and joins the two ends with a tiny crossfade, so there's no click at the join. Use “Preview the cut” to hear it first.",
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
        "Open SnipAudio in Safari or Chrome — there's no app to install. Tap the drop area to pick a song from Files or your music folder, drag the handles or use “Start at playhead” and “End at playhead” to set the cut, then download. It works the same way on Windows, Mac, Linux and iPad.",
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
  tagline: "Turn any song into a 30-second ringtone with fades.",
  metaTitle: "Ringtone Maker Online Free — Song to Ringtone Cutter",
  description:
    "Make a ringtone from any song or video in seconds. Pick the best 30 seconds, add fades and download an MP3 for Android or iPhone — free, no app, no upload.",
  keywords: [
    "ringtone maker",
    "ringtone maker online free",
    "ringtone cutter",
    "ringtone cutter online",
    "song to ringtone",
    "song to ringtone converter",
    "make ringtone from song",
    "make ringtone from video",
    "cut song for ringtone",
    "ringtone maker for iphone",
    "ringtone maker android",
    "mp3 cutter for ringtone",
  ],
  aliases: ["Ringtone Cutter", "Song to Ringtone Converter"],
  badge: "Ringtone-ready in 30 seconds",
  kicker: "Free Ringtone Maker & Cutter",
  heading: { before: "Make a ringtone from", highlight: "any song" },
  intro:
    "We pre-select a 30-second clip with smooth fades — just slide it to your favourite part and download. Works with songs and videos, on Android and iPhone. Free, private, no app needed.",
  icon: icons.bell,
  features: [
    {
      title: "Perfect length, preset",
      body: "Starts with a 30-second selection — the most an iPhone ringtone made in GarageBand can be — with gentle fades applied.",
      icon: icons.bell,
    },
    privacyFeature,
    freeFeature,
  ],
  stepsTitle: "How to make a ringtone from a song",
  steps: [
    { title: "Drop your song", body: "Any MP3, M4A, WAV or other audio file — or a video." },
    { title: "Slide the clip", body: "Drag the 30-second window to the best part." },
    { title: "Fine-tune fades", body: "Preview and adjust the fade in and out." },
    { title: "Download", body: "Save as MP3 and set it as your ringtone." },
  ],
  faqs: [
    {
      question: "How long should a ringtone be?",
      answer:
        "Around 20–30 seconds works best. Android accepts any length, but GarageBand on iPhone shortens ringtones to 30 seconds — so the clip starts at 30 seconds here, and can be stretched to 40 for Android.",
    },
    {
      question: "How do I set a custom ringtone on Android or Samsung?",
      answer:
        "Download the MP3, then open Settings → Sound (on Samsung, Sounds and vibration) → Ringtone and choose the file from your Downloads folder. Some phones list it under “Add ringtone”, “My sounds” or a + button.",
    },
    {
      question: "How do I make a ringtone for iPhone?",
      answer:
        "Make and download the clip here, then open Apple's free GarageBand app on your iPhone, import the clip into a project and tap Share → Ringtone. Keep it to 30 seconds or less, or GarageBand will shorten it for you.",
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
  metaTitle: "Audio Converter — M4A to MP3, WAV to MP3 Online Free",
  description:
    "Convert M4A, WAV, FLAC, OGG, AAC and Opus voice notes to MP3 or WAV online. Choose up to 320 kbps — free and instant, with no upload and no sign-up.",
  keywords: [
    "audio converter",
    "convert audio to mp3",
    "audio to mp3 converter",
    "m4a to mp3",
    "wav to mp3",
    "flac to mp3",
    "opus to mp3",
    "ogg to mp3",
    "aac to mp3",
    "mp3 to wav",
    "wav to mp3 320kbps",
    "convert audio to mp3 online free",
  ],
  aliases: ["MP3 Converter", "M4A to MP3 Converter", "WAV to MP3 Converter", "FLAC to MP3 Converter", "Opus to MP3 Converter"],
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
      question: "How do I convert M4A to MP3?",
      answer:
        "Drop the .m4a file here, leave the format on MP3, pick a bitrate and click Convert & Download. iPhone voice memos and iTunes Store purchases convert fine; songs downloaded from Apple Music are copy-protected and can't be opened.",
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
  metaTitle: "Video to MP3 — MP4 to MP3 & Extract Audio from Video",
  description:
    "Convert MP4 to MP3 and extract audio from MOV, WEBM or MKV videos on PC, Mac, iPhone or Android. Save MP3 up to 320 kbps or WAV — free, nothing uploaded.",
  keywords: [
    "video to mp3",
    "mp4 to mp3",
    "mp4 to mp3 converter",
    "video to mp3 converter",
    "extract audio from video",
    "extract audio from video online free",
    "video to audio converter",
    "extract audio from mp4",
    "mov to mp3",
    "webm to mp3",
    "mkv to mp3",
  ],
  aliases: ["MP4 to MP3 Converter", "Video to Audio Converter", "Audio Extractor"],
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
  metaTitle: "Fade In Fade Out Audio Online — Add Fade to MP3 Free",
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
];

export const getToolBySlug = (slug: string): Tool | undefined =>
  tools.find((tool) => tool.path === `/${slug}`);
