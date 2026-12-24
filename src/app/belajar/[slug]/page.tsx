import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LessonView } from "@/components/lessons/lesson-view";
import { ProgressButton } from "@/components/lessons/progress-button";
import { Button } from "@/components/ui/button";
import { parseLesson } from "@/lib/lesson-content";
import { lessons } from "@/lib/placeholder";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const lesson = lessons.find((l) => l.slug === slug);
  return { title: lesson?.title ?? "Materi tidak ditemukan" };
}

export default async function LessonPage({ params }: Props) {
  const { slug } = await params;
  const index = lessons.findIndex((l) => l.slug === slug);
  const lesson = lessons[index];
  if (!lesson) notFound();
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const { blocks } = parseLesson(lesson.content);
  return (
    <div className="wrap pt-[18px]">
      <Link href="/belajar">Semua materi</Link>
      <LessonView
        key={slug}
        blocks={blocks}
        header={
          <>
            <h1>{lesson.title}</h1>
            <p className="dim">
              Materi {index + 1} dari {lessons.length}, sekitar{" "}
              {lesson.estimatedMinutes} menit
            </p>
          </>
        }
      >
        {!next && (
          <div className="panel stack mt-7 bg-white">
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
          {lesson.status ? (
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
