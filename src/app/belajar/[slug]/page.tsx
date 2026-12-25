import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LessonView } from "@/components/lessons/lesson-view";
import { ProgressButton } from "@/components/lessons/progress-button";
import { Button } from "@/components/ui/button";
import { localLesson, localLessons } from "@/i18n/content";
import { getText } from "@/i18n/server";
import { fill } from "@/i18n/text";
import { getSession, hasPermission } from "@/lib/session";
import { getLesson, listLessons } from "@/services/lessons.service";

type Props = { params: Promise<{ slug: string }> };

/** Admins can open drafts to see how they will look. */
const readLesson = cache(async (slug: string) => {
  const userId = (await getSession())?.user.id ?? null;
  const includeDrafts =
    userId !== null && (await hasPermission(userId, { lessons: ["manage"] }));
  const lesson = await getLesson(slug, userId, { includeDrafts });
  return lesson && localLesson(lesson);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [lesson, { m }] = await Promise.all([readLesson(slug), getText()]);
  return { title: lesson?.title ?? m.lessons.notFound };
}

export default async function LessonPage({ params }: Props) {
  const { slug } = await params;
  const [{ m, count }, lesson, lessons] = await Promise.all([
    getText(),
    readLesson(slug),
    listLessons(null).then(localLessons),
  ]);
  if (!lesson) notFound();
  const index = lessons.findIndex((l) => l.slug === slug);
  const isDraft = index === -1;
  const previous = lessons[index - 1];
  const next = isDraft ? undefined : lessons[index + 1];
  const text = m.lessons;
  return (
    <div className="wrap pt-[18px]">
      <Link className="back-link" href="/belajar">
        {text.all}
      </Link>
      <LessonView
        key={slug}
        blocks={lesson.blocks}
        header={
          <>
            <h1>{lesson.title}</h1>
            <p className="dim">
              {isDraft
                ? text.draft
                : fill(text.number, { n: index + 1, total: lessons.length })}
              {", "}
              {count(m.common.minutes, lesson.estimatedMinutes)}
            </p>
          </>
        }
      >
        {!next && !isDraft && (
          <div className="panel stack mt-7">
            <h2>{text.end}</h2>
            <p>{text.endText}</p>
            <Button asChild className="justify-self-start">
              <Link href="/isi-warna">{text.outroButton}</Link>
            </Button>
          </div>
        )}
        <div className="line mt-7">
          {isDraft ? (
            <Button asChild variant="outline">
              <Link href="/kelola/materi">{text.toManage}</Link>
            </Button>
          ) : lesson.status ? (
            <ProgressButton slug={slug} status={lesson.status} />
          ) : (
            <Button asChild variant="outline">
              <Link href={`/masuk?kembali=/belajar/${slug}`}>
                {text.signIn}
              </Link>
            </Button>
          )}
        </div>
        <nav className="lesson-nav" aria-label={text.more}>
          {previous && (
            <Button asChild variant="outline">
              <Link href={`/belajar/${previous.slug}`}>
                <ChevronLeft className="icon rtl:-scale-x-100" aria-hidden />
                {previous.title}
              </Link>
            </Button>
          )}
          {next && (
            <Button asChild variant="outline" className="ms-auto">
              <Link href={`/belajar/${next.slug}`}>
                {next.title}
                <ChevronRight className="icon rtl:-scale-x-100" aria-hidden />
              </Link>
            </Button>
          )}
        </nav>
      </LessonView>
    </div>
  );
}
