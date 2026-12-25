import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { capitalize } from "@/lib/format";
import { getSession } from "@/lib/session";
import { LEVELS, type Level, type ProgressStatus } from "@/lib/types";
import { listLessons } from "@/services/lessons.service";

export const metadata: Metadata = { title: "Belajar dari nol" };

const LEVEL_NOTES: Record<Level, string> = {
  dasar: "Kenali kubusmu",
  menengah: "Lapis pertama dan kedua",
  lanjut: "Lapis terakhir",
};
const STATUS_COLOR: Record<ProgressStatus, string> = {
  selesai: "F",
  sedang: "D",
  belum: "U",
};

export default async function LessonsPage() {
  const session = await getSession();
  const signedIn = Boolean(session);
  const lessons = await listLessons(session?.user.id ?? null);
  if (!lessons.length)
    return (
      <div className="wrap">
        <div className="page-title">
          <div>
            <h1>Belajar dari nol</h1>
          </div>
        </div>
        <div className="empty">
          <h2>Belum ada materi</h2>
          <p>
            Materi yang ditayangkan admin akan muncul di sini. Sementara itu,
            solver tetap bisa kamu pakai.
          </p>
          <Button asChild>
            <Link href="/isi-warna">Isi warna kubus</Link>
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
          <h1>Belajar dari nol</h1>
          <p>
            {lessons.length} materi, dari mengenal keping sampai menyelesaikan
            kubus sendiri. Kerjakan berurutan.
          </p>
        </div>
        <div className="next-up">
          <Button asChild>
            <Link href={`/belajar/${(next ?? lessons[0]).slug}`}>
              {!next
                ? "Ulangi dari awal"
                : done > 0 || next.status === "sedang"
                  ? `Lanjutkan materi ${lessons.indexOf(next) + 1}`
                  : "Mulai belajar"}
            </Link>
          </Button>
          {signedIn && (
            <span className="dim">
              {done} dari {lessons.length} materi selesai
            </span>
          )}
        </div>
      </div>
      {!signedIn && (
        <p className="note mb-5">
          Semua materi bisa dibaca tanpa akun.{" "}
          <Link href="/masuk?kembali=/belajar">Masuk</Link> kalau kamu ingin
          kemajuanmu tersimpan.
        </p>
      )}
      {LEVELS.map((level) => {
        const group = lessons.filter((lesson) => lesson.level === level);
        if (!group.length) return null;
        return (
          <section key={level} className="level" aria-label={capitalize(level)}>
            <div className="level-names">
              <h2>{capitalize(level)}</h2>
              <p className="dim fine">{LEVEL_NOTES[level]}</p>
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
                      <span>{lesson.estimatedMinutes} menit</span>
                      {lesson.status && (
                        <span>
                          {lesson.status === "selesai" ? (
                            <>
                              <Check className="icon" aria-hidden />
                              Selesai
                            </>
                          ) : lesson.status === "sedang" ? (
                            "Sedang dipelajari"
                          ) : (
                            "Belum"
                          )}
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
      <div className="panel line apart mt-8">
        <div>
          <h2>Sudah menghafal rumusnya?</h2>
          <p>
            Acak kubusmu, isi warnanya, lalu bandingkan caramu dengan solusi
            dari solver.
          </p>
        </div>
        <Button asChild>
          <Link href="/isi-warna">Coba dengan kubusku</Link>
        </Button>
      </div>
    </div>
  );
}
