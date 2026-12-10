/**
 * Which files each tool will try to open.
 *
 * The browser is the decoder, so the real test is decodeAudioData itself; this
 * list only decides what the picker offers and what a drop is allowed to try.
 * It is deliberately generous (a file that fails to decode gets a specific
 * explanation from lib/audio/decode) — rejecting a playable file up front is
 * the worse failure. `.opus` matters in particular: it's how WhatsApp saves
 * voice notes, and desktop OSes often report it with no MIME type at all.
 */

export type MediaKind = "audio" | "video";

const AUDIO_EXTENSIONS = [
  "mp3", "wav", "wave", "ogg", "oga", "opus", "m4a", "m4b", "aac", "flac",
  "webm", "weba", "aif", "aiff", "aifc", "caf", "amr", "3gp", "3gpp", "mka", "mp2", "mpga",
];

const VIDEO_EXTENSIONS = ["mp4", "m4v", "mov", "webm", "mkv", "3gp", "3gpp", "ogv", "qt"];

const unique = (values: string[]): string[] => Array.from(new Set(values));

interface MediaRules {
  extensions: string[];
  mimePrefixes: string[];
  /** Chips shown on the dropzone: only formats that open in every modern browser */
  formats: string[];
  noun: string;
}

export const MEDIA: Record<MediaKind, MediaRules> = {
  // Audio tools also take videos: the audio track decodes just like a music file
  audio: {
    extensions: unique([...AUDIO_EXTENSIONS, ...VIDEO_EXTENSIONS]),
    mimePrefixes: ["audio/", "video/"],
    formats: ["MP3", "WAV", "M4A", "OGG", "OPUS", "FLAC", "AAC", "MP4"],
    noun: "audio",
  },
  video: {
    extensions: VIDEO_EXTENSIONS,
    mimePrefixes: ["video/"],
    formats: ["MP4", "MOV", "WEBM", "MKV", "M4V"],
    noun: "video",
  },
};

export const extensionOf = (name: string): string => {
  const match = /\.([^./\\]+)$/.exec(name);
  return match ? match[1].toLowerCase() : "";
};

/** Value for an <input type="file" accept>, MIME wildcards plus every extension. */
export const acceptAttribute = (kind: MediaKind): string => {
  const rules = MEDIA[kind];
  return [...rules.mimePrefixes.map((p) => `${p}*`), ...rules.extensions.map((e) => `.${e}`)].join(",");
};

/**
 * Whether a picked or dropped file is worth trying. Android pickers and some
 * desktop drops report an empty or generic type (application/octet-stream),
 * so the extension is checked as well as the MIME type.
 */
export const isAcceptedFile = (file: Pick<File, "name" | "type">, kind: MediaKind): boolean => {
  const rules = MEDIA[kind];
  const type = (file.type || "").toLowerCase();
  if (rules.mimePrefixes.some((prefix) => type.startsWith(prefix))) return true;
  return rules.extensions.includes(extensionOf(file.name));
};

export const isVideoFile = (file: Pick<File, "name" | "type">): boolean =>
  (file.type || "").toLowerCase().startsWith("video/") ||
  ["mp4", "m4v", "mov", "mkv", "ogv", "qt"].includes(extensionOf(file.name));
