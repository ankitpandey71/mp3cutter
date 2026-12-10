/**
 * Step-by-step guides that support the tool pages. Each one answers a real
 * question first (the one-sentence `answer`, which AI answer engines quote),
 * then walks through it, then sends the reader to the tool that does the job.
 *
 * Keep every claim checkable: platform behaviour (iOS, Android menus) is
 * stated only where it's documented, and nothing here promises more than the
 * tools do. Don't add a guide whose main keyword a tool page already targets
 * (e.g. "song cut kaise kare" is /hi's) — the two would compete.
 */

export interface GuideSection {
  heading: string;
  paragraphs?: string[];
  steps?: string[];
  /** A short highlighted note under the section */
  tip?: string;
}

export interface Guide {
  slug: string;
  path: string;
  language: "en" | "hi";
  /** On-page h1 */
  title: string;
  /** <title> without the site suffix */
  metaTitle: string;
  description: string;
  keywords: string[];
  /** Short label above the h1 and in lists */
  kicker: string;
  /** The question's direct answer, shown first */
  answer: string;
  sections: GuideSection[];
  faqs: { question: string; answer: string }[];
  /** The tools the guide uses, first one is the main call to action */
  tools: string[];
  /** Latin-script text for the social card (its font has no Devanagari) */
  card: { title: string; subtitle: string };
  published: string;
  updated: string;
}

const guide = (g: Omit<Guide, "path">): Guide => ({ ...g, path: `/guides/${g.slug}` });

export const iphoneRingtoneGuide = guide({
  slug: "set-song-as-iphone-ringtone",
  language: "en",
  title: "How to set any song as your iPhone ringtone (iOS 26, no GarageBand)",
  metaTitle: "Set Any Song as iPhone Ringtone — iOS 26, No GarageBand",
  description:
    "Make any song your iPhone ringtone in iOS 26: cut a clip under 30 seconds, save it to Files and tap Use as Ringtone. No GarageBand, no computer, free.",
  keywords: [
    "set song as ringtone iphone",
    "iphone ringtone without garageband",
    "ios 26 use as ringtone",
    "how to make iphone ringtone",
    "custom ringtone iphone free",
    "mp3 to iphone ringtone",
  ],
  kicker: "iPhone ringtone guide",
  answer:
    "On iOS 26 or later, cut the part of the song you want to under 30 seconds, save the MP3 to the Files app, long-press it, tap Share and choose Use as Ringtone. No GarageBand or computer is needed.",
  sections: [
    {
      heading: "What you need",
      paragraphs: [
        "An iPhone on iOS 26 or later, and the song as a file — an MP3 or M4A you own, a voice memo, or a video's soundtrack. Songs streamed from Apple Music, Spotify and other subscriptions are copy-protected and can't be used.",
        "The clip has to be shorter than 30 seconds, or iOS won't offer it as a ringtone. That's why MP3 Cut Karo's Ringtone Maker starts with a 29-second selection.",
      ],
    },
    {
      heading: "Step 1: Cut the clip on your iPhone",
      steps: [
        "Open the Ringtone Maker in Safari and tap to choose the song — or a video — from Files or your photo library.",
        "Drag the 29-second window to the part you want — usually the chorus. Tap play to preview.",
        "Adjust the fade in and fade out if you like, keep MP3 selected and tap Download.",
      ],
      tip: "Nothing is uploaded: the song is cut inside Safari on your phone, so it works with private recordings too.",
    },
    {
      heading: "Step 2: Set it as your ringtone",
      steps: [
        "Open the Files app and go to Downloads (or wherever Safari saved the file).",
        "Long-press the MP3 and tap Share.",
        "Scroll down the list of actions and tap Use as Ringtone. It becomes your ringtone straight away.",
      ],
      paragraphs: [
        "To use it for one person only, open their contact, tap Edit → Ringtone and pick it from the list. It also appears in Settings → Sounds & Haptics → Ringtone, alongside Apple's tones.",
      ],
    },
    {
      heading: "On iOS 18 or earlier",
      paragraphs: [
        "The Use as Ringtone action doesn't exist before iOS 26. You can either import the clip into GarageBand and export it as a ringtone from there, or download the M4R version from the Ringtone Maker on a computer and add it to your iPhone with Finder (Mac) or iTunes / Apple Devices (Windows) — drag-and-drop in Finder has been unreliable on some macOS versions, so GarageBand is the safer route on a Mac. Ringtones added from a computer can be up to 40 seconds long.",
      ],
    },
    {
      heading: "If Use as Ringtone doesn't appear",
      steps: [
        "Check the length: the clip must be under 30 seconds. Re-cut it shorter if it's 30 or more.",
        "Check the format: use the MP3 (or an M4A). Open the file from the Files app itself, not from a chat or cloud app's preview.",
        "Update your iPhone: early iOS 26 releases had reports of the option missing or freezing, fixed in later updates.",
        "Make sure it isn't a protected song from a streaming subscription — those can't be exported as files at all.",
      ],
    },
  ],
  faqs: [
    {
      question: "Is it free to make an iPhone ringtone this way?",
      answer:
        "Yes. iOS 26's Use as Ringtone is built in, and MP3 Cut Karo's Ringtone Maker is free with no signup or watermark. You don't need to buy a tone from the iTunes Store.",
    },
    {
      question: "Can I use a song from Apple Music or Spotify?",
      answer:
        "No. Streaming songs are copy-protected and can't be saved as files, so no ringtone tool can use them. Use a song file you own, such as a purchased download or your own recording.",
    },
    {
      question: "How long can an iPhone ringtone be?",
      answer:
        "Under 30 seconds when you set it from the Files app or GarageBand, and up to 40 seconds when you add an M4R from a computer.",
    },
    {
      question: "Can I make a ringtone from a video or a voice memo?",
      answer:
        "Yes. Open the video in the Ringtone Maker to cut its soundtrack, or use a voice memo — iOS 26 also offers Use as Ringtone from the Voice Memos app's share menu.",
    },
  ],
  tools: ["/ringtone-maker", "/video-to-mp3", "/m4a-to-mp3"],
  card: { title: "Any song as your iPhone ringtone", subtitle: "iOS 26 — no GarageBand, no computer, free." },
  published: "2026-12-10",
  updated: "2026-12-10",
});

export const ringtoneHindiGuide = guide({
  slug: "ringtone-kaise-banaye",
  language: "hi",
  title: "Ringtone Kaise Banaye — किसी भी गाने से रिंगटोन बनाएं",
  metaTitle: "Ringtone Kaise Banaye — गाने से रिंगटोन बनाने का आसान तरीका",
  description:
    "Ringtone kaise banaye? किसी भी गाने का पसंदीदा हिस्सा काटकर Android या iPhone के लिए फ्री रिंगटोन बनाएं — बिना ऐप, बिना अपलोड।",
  keywords: [
    "ringtone kaise banaye",
    "gane se ringtone kaise banaye",
    "रिंगटोन कैसे बनाएं",
    "apni ringtone kaise banaye",
    "mobile ringtone kaise set kare",
    "ringtone maker hindi",
  ],
  kicker: "रिंगटोन गाइड",
  answer:
    "गाना Ringtone Maker में खोलें, 29 सेकंड वाली पट्टी को पसंदीदा हिस्से पर खिसकाएं और MP3 डाउनलोड करें। फिर फ़ोन की Settings → Sound → Ringtone में जाकर वह फ़ाइल चुनें।",
  sections: [
    {
      heading: "आपको क्या चाहिए",
      paragraphs: [
        "गाने की फ़ाइल (MP3, M4A, WAV या कोई वीडियो) और एक ब्राउज़र — Chrome, Safari या कोई भी। कोई ऐप इंस्टॉल करने या साइन-अप करने की ज़रूरत नहीं है।",
        "आपकी फ़ाइल कहीं अपलोड नहीं होती: गाना आपके फ़ोन या कंप्यूटर के ब्राउज़र में ही कटता है।",
      ],
    },
    {
      heading: "स्टेप 1: गाने से रिंगटोन काटें",
      steps: [
        "Ringtone Maker खोलें और अपना गाना चुनें या उसे पेज पर खींचकर छोड़ें।",
        "29 सेकंड की पट्टी को गाने के सबसे अच्छे हिस्से पर खिसकाएं — जैसे कोरस। प्ले करके सुन लें।",
        "ज़रूरत हो तो फ़ेड इन / फ़ेड आउट बदलें, फिर Download दबाएं। Android और नए iPhone के लिए MP3 सही है।",
      ],
      tip: "Android पर रिंगटोन 40 सेकंड या उससे लंबी भी हो सकती है — पट्टी के किनारे खींचकर लंबाई बढ़ा लें।",
    },
    {
      heading: "स्टेप 2: Android फ़ोन पर रिंगटोन सेट करें",
      steps: [
        "Settings खोलें और Sound (Samsung पर Sounds and vibration) में जाएं।",
        "Ringtone पर टैप करें।",
        "+ बटन, “Add ringtone” या “My sounds” पर टैप करके Downloads फ़ोल्डर से अपनी MP3 चुनें।",
      ],
      paragraphs: [
        "अलग-अलग कंपनियों (Samsung, Xiaomi, Vivo, Oppo, Realme) के मेन्यू के नाम थोड़े अलग हो सकते हैं, लेकिन रास्ता लगभग यही रहता है।",
      ],
    },
    {
      heading: "स्टेप 2: iPhone पर रिंगटोन सेट करें",
      paragraphs: [
        "iOS 26 या उसके बाद: Files ऐप में डाउनलोड की गई MP3 को देर तक दबाएं, Share पर टैप करें और Use as Ringtone चुनें। क्लिप 30 सेकंड से छोटी होनी चाहिए — इसीलिए हम 29 सेकंड से शुरू करते हैं।",
        "पुराने iOS पर: कंप्यूटर पर M4R डाउनलोड करें और उसे Finder (Mac) या iTunes (Windows) से iPhone में डालें, या GarageBand इस्तेमाल करें (कुछ macOS वर्ज़न में Finder से ड्रैग-एंड-ड्रॉप ठीक से काम नहीं करता)।",
      ],
    },
  ],
  faqs: [
    {
      question: "क्या रिंगटोन बनाना फ्री है?",
      answer: "हां। MP3 Cut Karo पूरी तरह फ्री है — कोई साइन-अप नहीं, कोई वॉटरमार्क नहीं और कोई लिमिट नहीं।",
    },
    {
      question: "रिंगटोन कितने सेकंड की होनी चाहिए?",
      answer:
        "20 से 30 सेकंड सबसे अच्छी रहती है। Android किसी भी लंबाई की फ़ाइल ले लेता है, जबकि iPhone पर Files ऐप से सेट करने के लिए 30 सेकंड से छोटी होनी चाहिए।",
    },
    {
      question: "क्या वीडियो से रिंगटोन बना सकते हैं?",
      answer: "हां। वीडियो को Ringtone Maker में खोलें — उसकी आवाज़ अपने आप निकल आएगी और आप उसका कोई भी हिस्सा रिंगटोन बना सकते हैं।",
    },
    {
      question: "क्या Spotify या YouTube Music का गाना रिंगटोन बन सकता है?",
      answer:
        "नहीं। स्ट्रीमिंग ऐप्स के गाने सुरक्षित (copy-protected) होते हैं और फ़ाइल के रूप में सेव नहीं होते। अपने फ़ोन में मौजूद गाने की फ़ाइल इस्तेमाल करें।",
    },
  ],
  tools: ["/ringtone-maker", "/hi", "/video-to-mp3"],
  card: { title: "Ringtone Kaise Banaye", subtitle: "Kisi bhi gaane se free ringtone — Android aur iPhone." },
  published: "2026-12-10",
  updated: "2026-12-10",
});

export const guides: Guide[] = [iphoneRingtoneGuide, ringtoneHindiGuide];

export const getGuideBySlug = (slug: string): Guide | undefined => guides.find((g) => g.slug === slug);

/** Guides that use a tool, for linking back from it */
export const guidesForTool = (toolPath: string): Guide[] => guides.filter((g) => g.tools.includes(toolPath));
