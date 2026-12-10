import MP3Cutter, { type CutterPreset } from "@/components/cutter/MP3Cutter";
import ToolPageShell from "@/components/tools/ToolPageShell";
import { pageMetadata } from "@/lib/site";
import { ringtoneMaker } from "@/lib/tools";

export const metadata = pageMetadata({
  title: ringtoneMaker.metaTitle,
  description: ringtoneMaker.description,
  path: ringtoneMaker.path,
  keywords: ringtoneMaker.keywords,
});

/*
 * 29 seconds, not 30: an iPhone only takes a ringtone from the Files app if
 * it's under 30 seconds, and an MP3 runs a few hundredths of a second longer
 * than the audio that went in. Android takes any length, and a ringtone synced
 * from a computer can run to 40 seconds — hence the cap.
 */
const ringtonePreset: CutterPreset = {
  selectionLength: 29,
  maxSelection: 40,
  fadeIn: 1,
  fadeOut: 2,
  fileSuffix: "ringtone",
  formats: ["mp3", "m4r", "wav"],
  lengthWarning: {
    seconds: 29.9,
    message:
      "iPhones only accept ringtones under 30 seconds from the Files app — shorten it a little if it's for an iPhone. Android takes any length.",
  },
};

const RingtoneMakerPage = () => {
  return (
    <ToolPageShell tool={ringtoneMaker}>
      <MP3Cutter preset={ringtonePreset} />
    </ToolPageShell>
  );
};

export default RingtoneMakerPage;
