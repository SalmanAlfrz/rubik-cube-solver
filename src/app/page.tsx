import Link from "next/link";
import { connection } from "next/server";
import { BookOpen, Grid3x3 } from "lucide-react";
import { MiniCube } from "@/components/cube";
import { FoldDemo } from "@/components/home/fold-demo";
import { HeroDemo } from "@/components/home/hero-demo";
import { PatternCard } from "@/components/pattern-card";
import { Button } from "@/components/ui/button";
import { localLessons, localPatterns } from "@/i18n/content";
import { getText } from "@/i18n/server";
import { invertMoves, maskedState, splitMoves, stateAfter } from "@/lib/cube";
import { listLessons } from "@/services/lessons.service";
import { listPatterns } from "@/services/patterns.service";

const FOLD_STATE = stateAfter(
  3,
  invertMoves(splitMoves("R U' F2 D B' L2 U R' F D2 L B2 U' R2 F' D L' U2")),
);
const LESSON_PICTURES = [
  <MiniCube key="1" state={maskedState("sudut")} />,
  <MiniCube key="2" algorithm="R" />,
  <MiniCube key="3" state={maskedState("lapis-1")} />,
];

export default async function Home() {
  // The content comes from the database at request time, never at build time.
  await connection();
  const [{ m, count }, lessons, patterns] = await Promise.all([
    getText(),
    listLessons(null).then(localLessons),
    listPatterns().then(localPatterns),
  ]);
  const { home } = m;
  return (
    <>
      <HeroDemo>
        <div className="hero-words">
          <h1>{home.title}</h1>
          <p>{home.intro}</p>
          <div className="line fills">
            <Button asChild size="lg">
              <Link href="/isi-warna">
                <Grid3x3 className="icon" aria-hidden />
                {home.fill}
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/belajar">
                <BookOpen className="icon" aria-hidden />
                {home.learn}
              </Link>
            </Button>
          </div>
          <p className="line">
            <Link href="/scan">{home.scan}</Link>
            <Link href="/pola">{home.tryPatterns}</Link>
          </p>
        </div>
      </HeroDemo>

      <section className="section wrap two-up">
        <div>
          <h2>{home.how}</h2>
          <ol className="numbered">
            <li>
              <div>
                <h3>{home.copy}</h3>
                <p>{home.copyText}</p>
              </div>
            </li>
            <li>
              <div>
                <h3>{home.check}</h3>
                <p>{home.checkText}</p>
              </div>
            </li>
            <li>
              <div>
                <h3>{home.follow}</h3>
                <p>{home.followText}</p>
              </div>
            </li>
          </ol>
        </div>
        <FoldDemo state={FOLD_STATE} />
      </section>

      {lessons.length > 0 && (
        <section className="section wrap">
          <div className="line apart section-head">
            <h2>{home.beginners}</h2>
            <Link href="/belajar">{home.allLessons}</Link>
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
                  <span>
                    {count(m.common.minutes, lesson.estimatedMinutes)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {patterns.length > 0 && (
        <section className="section wrap">
          <div className="line apart section-head">
            <h2>{home.patterns}</h2>
            <Link href="/pola">{home.allPatterns}</Link>
          </div>
          <ul className="gallery is-four">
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
