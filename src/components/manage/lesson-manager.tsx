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
import { useText } from "@/i18n/client";
import { lessonProblemText } from "@/i18n/cube-text";
import { fill } from "@/i18n/text";
import { parseLesson } from "@/lib/lesson-content";
import { sendJson } from "@/lib/send";
import { slugify } from "@/lib/slug";
import { LEVELS, type ManagedLesson } from "@/lib/types";
import { FormDialog } from "./form-dialog";
import { ManageShell } from "./manage-shell";

export function LessonManager({ lessons }: { lessons: ManagedLesson[] }) {
  const { m, count } = useText();
  const { manage: text, field } = m;
  return (
    <ManageShell
      title={text.lessonsTitle}
      path="/kelola/materi"
      action={<LessonForm nextOrder={(lessons.at(-1)?.orderIndex ?? 0) + 1} />}
    >
      {lessons.length === 0 ? (
        <div className="empty">
          <h2>{m.lessons.empty}</h2>
          <p>{text.lessonsEmpty}</p>
        </div>
      ) : (
        <div className="scroll-x as-cards with-number">
          <table className="data-table">
            <thead>
              <tr>
                <th>{field.orderIndex}</th>
                <th>{field.title}</th>
                <th>{field.level}</th>
                <th>{text.readingTime}</th>
                <th>{text.published}</th>
                <th>
                  <span className="sr-only">{m.common.actions}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lessons.map((lesson) => (
                <tr key={lesson.id}>
                  <td className="num" data-label={field.orderIndex}>
                    {lesson.orderIndex}
                  </td>
                  <td data-label={field.title}>
                    <Link
                      href={`/belajar/${lesson.slug}`}
                      className="font-semibold"
                    >
                      {lesson.title}
                    </Link>
                    <div className="dim fine">{lesson.summary}</div>
                  </td>
                  <td data-label={field.level}>
                    {m.lessons.level[lesson.level]}
                  </td>
                  <td data-label={text.readingTime}>
                    {count(m.common.minutes, lesson.estimatedMinutes)}
                  </td>
                  <td data-label={text.published}>
                    <PublishSwitch lesson={lesson} />
                  </td>
                  <td>
                    <div className="line">
                      <LessonForm lesson={lesson} />
                      <DeleteButton
                        url={`/api/admin/lessons/${lesson.id}`}
                        label={fill(text.remove, { title: lesson.title })}
                        title={fill(text.removeLessonTitle, {
                          title: lesson.title,
                        })}
                        description={text.removeLessonText}
                        done={text.lessonRemoved}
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
  const { m } = useText();
  const text = m.manage;
  const [pending, setPending] = useState(false);
  return (
    <Switch
      aria-label={fill(text.publish, { title: lesson.title })}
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
            ? (sent.message ?? m.common.offline)
            : fill(isPublished ? text.shown : text.hidden, {
                title: lesson.title,
              }),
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
  const { m } = useText();
  const { manage: text, field } = m;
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
            {text.edit}
          </Button>
        ) : (
          <Button>
            <Plus className="icon" aria-hidden />
            {text.addLesson}
          </Button>
        )
      }
      title={lesson ? text.editLesson : text.addLesson}
      submitLabel={text.saveLesson}
      saved={text.lessonSaved}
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
          {field.title}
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
          {field.slug}
          <input
            name="slug"
            required
            maxLength={80}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title={text.slugHelp}
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
          />
          <small>/belajar/{slug || text.slugExample}</small>
        </label>
      </div>
      <div className="columns">
        <label className="field">
          {field.level}
          <select name="level" defaultValue={lesson?.level ?? "dasar"}>
            {LEVELS.map((level) => (
              <option key={level} value={level}>
                {m.lessons.level[level]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {field.orderIndex}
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
          {field.estimatedMinutes}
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
        {field.summary}
        <input
          name="summary"
          required
          maxLength={200}
          defaultValue={lesson?.summary}
        />
      </label>
      <div className="stack gap-2">
        <label className="field">
          {field.content}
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
            <p key={`${problem.line}-${problem.key}`} className="fine">
              {fill(text.line, {
                line: problem.line,
                problem: lessonProblemText(m, problem),
              })}
            </p>
          ))}
        </div>
        <details className="fine">
          <summary>{text.syntax}</summary>
          <p className="mt-2">{text.syntaxText}</p>
          <pre dir="ltr" className="note mt-2 overflow-x-auto">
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
            {fill(text.syntaxMasks, { masks: MASKS.join(", ") })}
          </p>
        </details>
      </div>
      <label className="line font-medium">
        <Switch name="isPublished" defaultChecked={lesson?.isPublished} />
        {text.publishNow}
      </label>
    </FormDialog>
  );
}
