import Link from "next/link";
import { Check } from "lucide-react";
import { LinkText } from "@/components/link-text";
import { Button } from "@/components/ui/button";
import { localLessons } from "@/i18n/content";
import { getText, pageTitle } from "@/i18n/server";
import { fill } from "@/i18n/text";
import { getSession } from "@/lib/session";
import { LEVELS, type ProgressStatus } from "@/lib/types";
import { listLessons } from "@/services/lessons.service";

export const generateMetadata = pageTitle((m) => m.home.learn);

const STATUS_COLOR: Record<ProgressStatus, string> = {
  selesai: "F",
  sedang: "D",
  belum: "U",
};

export default async function LessonsPage() {
  const [session, { m, count }] = await Promise.all([getSession(), getText()]);
  const signedIn = Boolean(session);
  const lessons = await localLessons(
    await listLessons(session?.user.id ?? null),
  );
  const text = m.lessons;
  if (!lessons.length)
    return (
      <div className="wrap">
        <div className="page-title">
          <div>
            <h1>{m.home.learn}</h1>
          </div>
        </div>
        <div className="empty">
          <h2>{text.empty}</h2>
          <p>{text.emptyText}</p>
          <Button asChild>
            <Link href="/isi-warna">{m.home.fill}</Link>
          </Button>
        </div>
      </div>
    );
  const next = lessons.find((lesson) => lesson.status !== "selesai");
  const done = lessons.filter((lesson) => lesson.status === "selesai").length;
  return (
    <div className="wrap">
      <div className="page-title">
        <div>
          <h1>{m.home.learn}</h1>
          <p>{count(text.intro, lessons.length)}</p>
        </div>
        <div className="next-up">
          <Button asChild>
            <Link href={`/belajar/${(next ?? lessons[0]).slug}`}>
              {!next
                ? text.restart
                : done > 0 || next.status === "sedang"
                  ? fill(text.resume, { n: lessons.indexOf(next) + 1 })
                  : text.begin}
            </Link>
          </Button>
          {signedIn && (
            <span className="dim">
              {fill(text.progress, { done, n: lessons.length })}
            </span>
          )}
        </div>
      </div>
      {!signedIn && (
        <p className="note mb-5">
          <LinkText text={text.guest} href="/masuk?kembali=/belajar" />
        </p>
      )}
      <div className="levels">
        {LEVELS.map((level) => {
          const group = lessons.filter((lesson) => lesson.level === level);
          if (!group.length) return null;
          return (
            <section
              key={level}
              className="level"
              aria-label={text.level[level]}
            >
              <div className="level-names">
                <h2>{text.level[level]}</h2>
                <p className="dim fine">{text.levelNote[level]}</p>
              </div>
              <ol className="frame nine">
                {group.map((lesson) => (
                  <li key={lesson.slug}>
                    <Link
                      href={`/belajar/${lesson.slug}`}
                      data-color={STATUS_COLOR[lesson.status ?? "belum"]}
                    >
                      <span className="nine-number">
                        {lessons.indexOf(lesson) + 1}
                      </span>
                      <div>
                        <h3>{lesson.title}</h3>
                        <p>{lesson.summary}</p>
                      </div>
                      <div className="nine-foot">
                        <span>
                          {count(m.common.minutes, lesson.estimatedMinutes)}
                        </span>
                        {lesson.status && (
                          <span>
                            {lesson.status === "selesai" && (
                              <Check className="icon" aria-hidden />
                            )}
                            {text.status[lesson.status]}
                          </span>
                        )}
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
      <div className="panel line apart mt-8">
        <div>
          <h2>{text.outro}</h2>
          <p>{text.outroText}</p>
        </div>
        <Button asChild>
          <Link href="/isi-warna">{text.outroButton}</Link>
        </Button>
      </div>
    </div>
  );
}
