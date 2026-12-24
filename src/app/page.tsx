import Link from "next/link";
import { connection } from "next/server";
import { BookOpen, Grid3x3 } from "lucide-react";
import { MiniCube } from "@/components/cube";
import { FoldDemo } from "@/components/home/fold-demo";
import { HeroDemo } from "@/components/home/hero-demo";
import { PatternCard } from "@/components/pattern-card";
import { Button } from "@/components/ui/button";
import { invertMoves, maskedState, splitMoves, stateAfter } from "@/lib/cube";
import { listLessons } from "@/services/lessons.service";
import { listPatterns } from "@/services/patterns.service";

const FOLD_STATE = stateAfter(
  3,
  invertMoves(splitMoves("R U' F2 D B' L2 U R' F D2 L B2 U' R2 F' D L' U2")),
);
const LESSON_PICTURES = [
  <MiniCube key="1" state={maskedState("sudut")} className="size-[84px]" />,
  <MiniCube key="2" algorithm="R" className="size-[84px]" />,
  <MiniCube key="3" state={maskedState("lapis-1")} className="size-[84px]" />,
];

export default async function Home() {
  // The content comes from the database at request time, never at build time.
  await connection();
  const [lessons, patterns] = await Promise.all([
    listLessons(null),
    listPatterns(),
  ]);
  return (
    <>
      <HeroDemo>
        <div className="hero-words">
          <h1>Selesaikan kubus yang kamu pegang</h1>
          <p>
            Isi warna keenam sisinya, lalu ikuti langkah putarannya satu per
            satu di kubus 3D.
          </p>
          <div className="line">
            <Button asChild size="lg">
              <Link href="/isi-warna">
                <Grid3x3 className="icon" aria-hidden />
                Isi warna kubus
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/belajar">
                <BookOpen className="icon" aria-hidden />
                Belajar dari nol
              </Link>
            </Button>
          </div>
          <p className="line">
            <Link href="/scan">Scan dengan kamera</Link>
            <Link href="/pola">Coba pola kubus</Link>
          </p>
        </div>
      </HeroDemo>

      <section className="section wrap two-up">
        <div>
          <h2>Dari kubus acak sampai selesai</h2>
          <ol className="numbered">
            <li>
              <div>
                <h3>Salin warnanya</h3>
                <p>
                  Enam sisi, satu per satu. Warna tengah sudah terisi sebagai
                  patokan, jadi kamu tahu sisi mana yang sedang diisi.
                </p>
              </div>
            </li>
            <li>
              <div>
                <h3>Kami periksa dulu</h3>
                <p>
                  Kalau ada warna yang salah salin, stiker yang perlu dicek
                  langsung ditandai.
                </p>
              </div>
            </li>
            <li>
              <div>
                <h3>Ikuti langkahnya</h3>
                <p>
                  Kubus 3x3 selesai dalam sekitar 20 gerakan. Warna tiap ubin
                  menunjukkan sisi yang diputar: ubin merah berarti putar sisi
                  yang tengahnya merah.
                </p>
              </div>
            </li>
          </ol>
        </div>
        <FoldDemo state={FOLD_STATE} />
      </section>

      {lessons.length > 0 && (
        <section className="section wrap">
          <div className="line apart mb-6">
            <h2>Belum pernah menyelesaikan kubus?</h2>
            <Link href="/belajar">Lihat semua materi</Link>
          </div>
          <ul className="rows">
            {lessons.slice(0, 3).map((lesson, i) => (
              <li key={lesson.slug}>
                <Link className="row-link" href={`/belajar/${lesson.slug}`}>
                  {LESSON_PICTURES[i]}
                  <span>
                    <h3>{lesson.title}</h3>
                    <span className="dim">{lesson.summary}</span>
                  </span>
                  <span>{lesson.estimatedMinutes} menit</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {patterns.length > 0 && (
        <section className="section wrap">
          <div className="line apart mb-3">
            <h2>Pola dari kubus yang sudah selesai</h2>
            <Link href="/pola">Lihat semua pola</Link>
          </div>
          <ul className="gallery">
            {patterns.slice(0, 4).map((pattern) => (
              <li key={pattern.slug}>
                <PatternCard pattern={pattern} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
