import { connection } from "next/server";
import { PatternGallery } from "@/components/patterns/pattern-gallery";
import { localPatterns } from "@/i18n/content";
import { getText, pageTitle } from "@/i18n/server";
import { listPatterns } from "@/services/patterns.service";

export const generateMetadata = pageTitle((m) => m.patterns.title);

export default async function PatternsPage() {
  await connection();
  const patterns = await localPatterns(await listPatterns());
  const text = (await getText()).m.patterns;
  return (
    <div className="wrap">
      <div className="page-title">
        <div>
          <h1>{text.title}</h1>
          <p>{text.intro}</p>
        </div>
      </div>
      <PatternGallery patterns={patterns} />
    </div>
  );
}
