import MP3Cutter from "@/components/cutter/MP3Cutter";
import ToolPageShell from "@/components/tools/ToolPageShell";
import { pageMetadata } from "@/lib/site";
import { hindiCutter } from "@/lib/tools";

export const metadata = pageMetadata({
  title: hindiCutter.metaTitle,
  description: hindiCutter.description,
  path: hindiCutter.path,
  keywords: hindiCutter.keywords,
  locale: "hi_IN",
  languages: hindiCutter.languages,
});

const HindiCutterPage = () => {
  return (
    <ToolPageShell tool={hindiCutter}>
      <MP3Cutter />
    </ToolPageShell>
  );
};

export default HindiCutterPage;
