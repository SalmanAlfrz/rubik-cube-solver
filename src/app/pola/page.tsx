import type { Metadata } from "next";
import { PatternGallery } from "@/components/patterns/pattern-gallery";
import { patterns } from "@/lib/placeholder";

export const metadata: Metadata = { title: "Pola kubus" };

export default function PatternsPage() {
  return (
    <div className="wrap">
      <div className="page-title">
        <div>
          <h1>Pola kubus</h1>
          <p>
            Mulai dari kubus yang sudah selesai, ikuti gerakannya, dan polanya
            muncul.
          </p>
        </div>
      </div>
      <PatternGallery patterns={patterns} />
    </div>
  );
}
