"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/delete-button";
import { Switch } from "@/components/ui/switch";
import { MASKS } from "@/lib/cube";
import { capitalize } from "@/lib/format";
import { parseLesson } from "@/lib/lesson-content";
import { sendJson } from "@/lib/send";
import { slugify } from "@/lib/slug";
import { LEVELS, type ManagedLesson } from "@/lib/types";
import { FormDialog } from "./form-dialog";
import { ManageShell } from "./manage-shell";

export function LessonManager({ lessons }: { lessons: ManagedLesson[] }) {
  return (
    <ManageShell
      title="Kelola materi"
      path="/kelola/materi"
      action={<LessonForm nextOrder={(lessons.at(-1)?.orderIndex ?? 0) + 1} />}
    >
      {lessons.length === 0 ? (
        <div className="empty">
          <h2>Belum ada materi</h2>
          <p>Tekan Tambah materi untuk menulis yang pertama.</p>
        </div>
      ) : (
        <div className="scroll-x as-cards">
          <table className="data-table">
            <thead>
              <tr>
                <th>Urutan</th>
                <th>Judul</th>
                <th>Tingkat</th>
                <th>Waktu baca</th>
                <th>Tayang</th>
                <th>
                  <span className="sr-only">Tindakan</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lessons.map((lesson) => (
                <tr key={lesson.id}>
                  <td className="num" data-label="Urutan">
                    {lesson.orderIndex}
                  </td>
                  <td className="is-wide" data-label="Judul">
                    <Link
                      href={`/belajar/${lesson.slug}`}
                      className="font-semibold"
                    >
                      {lesson.title}
                    </Link>
                    <div className="dim fine">{lesson.summary}</div>
                  </td>
                  <td data-label="Tingkat">{capitalize(lesson.level)}</td>
                  <td data-label="Waktu baca">
                    {lesson.estimatedMinutes} menit
                  </td>
                  <td data-label="Tayang">
                    <PublishSwitch lesson={lesson} />
                  </td>
                  <td>
                    <div className="line">
                      <LessonForm lesson={lesson} />
                      <DeleteButton
                        url={`/api/admin/lessons/${lesson.id}`}
                        label={`Hapus ${lesson.title}`}
                        title={`Hapus materi "${lesson.title}"?`}
                        description="Kemajuan pengguna untuk materi ini ikut terhapus. Kalau hanya ingin menyembunyikannya, matikan Tayang."
                        done="Materi dihapus"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ManageShell>
  );
}

function PublishSwitch({ lesson }: { lesson: ManagedLesson }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <Switch
      aria-label={`Tayangkan ${lesson.title}`}
      checked={lesson.isPublished}
      disabled={pending}
      onCheckedChange={async (isPublished) => {
        setPending(true);
        const sent = await sendJson(
          `/api/admin/lessons/${lesson.id}`,
          "PATCH",
          { isPublished },
        );
        setPending(false);
        toast(
          !sent.ok
            ? sent.message
            : `${lesson.title} ${isPublished ? "ditayangkan" : "disembunyikan"}`,
        );
        if (sent.ok) router.refresh();
      }}
    />
  );
}

function LessonForm({
  lesson,
  nextOrder,
}: {
  lesson?: ManagedLesson;
  nextOrder?: number;
}) {
  const [slug, setSlug] = useState(lesson?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(lesson));
  const [content, setContent] = useState(lesson?.content ?? "");
  const { problems } = parseLesson(content);
  return (
    <FormDialog
      trigger={
        lesson ? (
          <Button variant="ghost">
            <Pencil className="icon" aria-hidden />
            Ubah
          </Button>
        ) : (
          <Button>
            <Plus className="icon" aria-hidden />
            Tambah materi
          </Button>
        )
      }
      title={lesson ? "Ubah materi" : "Tambah materi"}
      submitLabel="Simpan materi"
      saved="Materi disimpan"
      url={lesson ? `/api/admin/lessons/${lesson.id}` : "/api/admin/lessons"}
      method={lesson ? "PATCH" : "POST"}
      canSave={problems.length === 0}
      onOpen={() => {
        setSlug(lesson?.slug ?? "");
        setSlugTouched(Boolean(lesson));
        setContent(lesson?.content ?? "");
      }}
      values={(data) => ({
        title: data.get("title"),
        slug: data.get("slug"),
        level: data.get("level"),
        orderIndex: Number(data.get("orderIndex")),
        estimatedMinutes: Number(data.get("estimatedMinutes")),
        summary: data.get("summary"),
        content: data.get("content"),
        isPublished: data.get("isPublished") === "on",
      })}
    >
      <div className="columns">
        <label className="field">
          Judul
          <input
            name="title"
            required
            maxLength={120}
            defaultValue={lesson?.title}
            onChange={(e) => {
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
          />
        </label>
        <label className="field">
          Alamat halaman
          <input
            name="slug"
            required
            maxLength={80}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="Huruf kecil, angka, dan tanda hubung"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
          />
          <small>/belajar/{slug || "judul-materi"}</small>
        </label>
      </div>
      <div className="columns">
        <label className="field">
          Tingkat
          <select name="level" defaultValue={lesson?.level ?? "dasar"}>
            {LEVELS.map((level) => (
              <option key={level} value={level}>
                {capitalize(level)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Urutan
          <input
            name="orderIndex"
            type="number"
            min={1}
            max={999}
            required
            defaultValue={lesson?.orderIndex ?? nextOrder}
          />
        </label>
        <label className="field">
          Waktu baca (menit)
          <input
            name="estimatedMinutes"
            type="number"
            min={1}
            max={240}
            required
            defaultValue={lesson?.estimatedMinutes ?? 5}
          />
        </label>
      </div>
      <label className="field">
        Ringkasan
        <input
          name="summary"
          required
          maxLength={200}
          defaultValue={lesson?.summary}
        />
      </label>
      <div className="stack gap-2">
        <label className="field">
          Isi materi
          <textarea
            name="content"
            required
            maxLength={20000}
            className="min-h-[260px]"
            value={content}
            aria-invalid={problems.length > 0 || undefined}
            onChange={(e) => setContent(e.target.value)}
          />
        </label>
        <div aria-live="polite">
          {problems.slice(0, 3).map((problem) => (
            <p key={`${problem.line}-${problem.message}`} className="fine">
              Baris {problem.line}: {problem.message}
            </p>
          ))}
        </div>
        <details className="fine">
          <summary>Cara menulis judul bagian dan peragaan kubus</summary>
          <p className="mt-2">
            Awali baris dengan ## untuk judul bagian dan - untuk daftar. Apit
            kata dengan **dua bintang** supaya tebal. Blok ini membuat kartu
            dengan tombol yang memperagakan gerakan di kubus 3D:
          </p>
          <pre className="note scroll-x mt-2">
            {`:::peraga
judul: Garis
pegang: z2
sorot: palang-kuning
gerakan: F R U R' U' F'
ulang: 1
tombol: Peragakan
Penjelasan singkat di bawah judul.
:::`}
          </pre>
          <p className="mt-2">
            Baris pengaturan yang tidak perlu boleh dihapus. Pilihan sorot:{" "}
            {MASKS.join(", ")}.
          </p>
        </details>
      </div>
      <label className="line font-medium">
        <Switch name="isPublished" defaultChecked={lesson?.isPublished} />
        Tayangkan ke pengguna
      </label>
    </FormDialog>
  );
}
