import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LessonView } from "@/components/lessons/lesson-view";
import { ProgressButton } from "@/components/lessons/progress-button";
import { Button } from "@/components/ui/button";
import { parseLesson } from "@/lib/lesson-content";
import { getSession, hasPermission } from "@/lib/session";
import { getLesson, listLessons } from "@/services/lessons.service";

type Props = { params: Promise<{ slug: string }> };

/** Admins can open drafts to see how they will look. */
const readLesson = cache(async (slug: string) => {
  const userId = (await getSession())?.user.id ?? null;
  const includeDrafts =
    userId !== null && (await hasPermission(userId, { lessons: ["manage"] }));
  return getLesson(slug, userId, { includeDrafts });
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const lesson = await readLesson(slug);
  return { title: lesson?.title ?? "Materi tidak ditemukan" };
}

export default async function LessonPage({ params }: Props) {
  const { slug } = await params;
  const [lesson, lessons] = await Promise.all([
    readLesson(slug),
    listLessons(null),
  ]);
  if (!lesson) notFound();
  const index = lessons.findIndex((l) => l.slug === slug);
  const isDraft = index === -1;
  const previous = lessons[index - 1];
  const next = isDraft ? undefined : lessons[index + 1];
  const { blocks } = parseLesson(lesson.content);
  return (
    <div className="wrap pt-[18px]">
      <Link className="back-link" href="/belajar">
        Semua materi
      </Link>
      <LessonView
        key={slug}
        blocks={blocks}
        header={
          <>
            <h1>{lesson.title}</h1>
            <p className="dim">
              {isDraft
                ? "Draf, baru terlihat oleh admin"
                : `Materi ${index + 1} dari ${lessons.length}`}
              , sekitar {lesson.estimatedMinutes} menit
            </p>
          </>
        }
      >
        {!next && !isDraft && (
          <div className="panel stack mt-7">
            <h2>Kamu sudah sampai di ujung jalur pemula</h2>
            <p>
              Acak kubusmu sendiri dan coba dari awal. Kalau tersangkut, isi
              warnanya dan minta langkah dari solver.
            </p>
            <Button asChild className="justify-self-start">
              <Link href="/isi-warna">Coba dengan kubusku</Link>
            </Button>
          </div>
        )}
        <div className="line mt-7">
          {isDraft ? (
            <Button asChild variant="outline">
              <Link href="/kelola/materi">Kembali ke kelola materi</Link>
            </Button>
          ) : lesson.status ? (
            <ProgressButton slug={slug} status={lesson.status} />
          ) : (
            <Button asChild variant="outline">
              <Link href={`/masuk?kembali=/belajar/${slug}`}>
                Masuk untuk menandai selesai
              </Link>
            </Button>
          )}
        </div>
        <nav className="lesson-nav" aria-label="Materi lain">
          {previous && (
            <Button asChild variant="outline">
              <Link href={`/belajar/${previous.slug}`}>
                <ChevronLeft className="icon" aria-hidden />
                {previous.title}
              </Link>
            </Button>
          )}
          {next && (
            <Button asChild variant="outline" className="ml-auto">
              <Link href={`/belajar/${next.slug}`}>
                {next.title}
                <ChevronRight className="icon" aria-hidden />
              </Link>
            </Button>
          )}
        </nav>
      </LessonView>
    </div>
  );
}
