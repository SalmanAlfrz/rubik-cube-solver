import type { Metadata } from "next";
import { connection } from "next/server";
import { PatternGallery } from "@/components/patterns/pattern-gallery";
import { listPatterns } from "@/services/patterns.service";

export const metadata: Metadata = { title: "Pola kubus" };

export default async function PatternsPage() {
  await connection();
  const patterns = await listPatterns();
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
