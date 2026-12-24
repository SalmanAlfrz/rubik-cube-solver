import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { isDuplicate } from "@/db/errors";
import { lessonProgress, lessons } from "@/db/schema";
import type {
  Lesson,
  LessonSummary,
  ManagedLesson,
  ProgressStatus,
} from "@/lib/types";
import type {
  CreateLessonInput,
  UpdateLessonInput,
} from "@/validators/lessons";

const summaryFields = {
  slug: lessons.slug,
  title: lessons.title,
  level: lessons.level,
  summary: lessons.summary,
  estimatedMinutes: lessons.estimatedMinutes,
  progress: lessonProgress.status,
};
const managedFields = {
  id: lessons.id,
  slug: lessons.slug,
  title: lessons.title,
  level: lessons.level,
  summary: lessons.summary,
  content: lessons.content,
  orderIndex: lessons.orderIndex,
  estimatedMinutes: lessons.estimatedMinutes,
  isPublished: lessons.isPublished,
};

const progressOf = (userId: string | null) =>
  and(
    eq(lessonProgress.lessonId, lessons.id),
    // Guests match nothing: no account has an empty id.
    eq(lessonProgress.userId, userId ?? ""),
  );

function withStatus<T extends { progress: ProgressStatus | null }>(
  { progress, ...lesson }: T,
  userId: string | null,
) {
  return { ...lesson, status: userId ? (progress ?? "belum") : null };
}

/** Published lessons in learning order, with the reader's own progress. */
export async function listLessons(
  userId: string | null,
): Promise<LessonSummary[]> {
  const rows = await db
    .select(summaryFields)
    .from(lessons)
    .leftJoin(lessonProgress, progressOf(userId))
    .where(eq(lessons.isPublished, true))
    .orderBy(asc(lessons.orderIndex), asc(lessons.title));
  return rows.map((row) => withStatus(row, userId));
}

/** One lesson. Drafts only show up when `includeDrafts` is set. */
export async function getLesson(
  slug: string,
  userId: string | null,
  { includeDrafts = false } = {},
): Promise<(Lesson & { isPublished: boolean }) | null> {
  const [row] = await db
    .select({
      ...summaryFields,
      content: lessons.content,
      isPublished: lessons.isPublished,
    })
    .from(lessons)
    .leftJoin(lessonProgress, progressOf(userId))
    .where(
      and(
        eq(lessons.slug, slug),
        includeDrafts ? undefined : eq(lessons.isPublished, true),
      ),
    )
    .limit(1);
  return row ? withStatus(row, userId) : null;
}

/** Saves how far this user is with a lesson. False when there is none. */
export async function setProgress(
  userId: string,
  slug: string,
  status: ProgressStatus,
) {
  const [lesson] = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(and(eq(lessons.slug, slug), eq(lessons.isPublished, true)))
    .limit(1);
  if (!lesson) return false;
  const completedAt = status === "selesai" ? new Date() : null;
  await db
    .insert(lessonProgress)
    .values({ userId, lessonId: lesson.id, status, completedAt })
    .onConflictDoUpdate({
      target: [lessonProgress.userId, lessonProgress.lessonId],
      set: { status, completedAt },
    });
  return true;
}

// --- Managing lessons -------------------------------------------------------
// Only call these behind a check for { lessons: ["manage"] }.

export async function listAllLessons(): Promise<ManagedLesson[]> {
  return db
    .select(managedFields)
    .from(lessons)
    .orderBy(asc(lessons.orderIndex), asc(lessons.title));
}

/** Null when another lesson already has this slug. */
export async function createLesson(
  input: CreateLessonInput,
): Promise<ManagedLesson | null> {
  const [lesson] = await db
    .insert(lessons)
    .values(input)
    .onConflictDoNothing({ target: lessons.slug })
    .returning(managedFields);
  return lesson ?? null;
}

export async function updateLesson(
  id: string,
  input: UpdateLessonInput,
): Promise<ManagedLesson | "missing" | "slug-taken"> {
  try {
    const [lesson] = await db
      .update(lessons)
      .set(input)
      .where(eq(lessons.id, id))
      .returning(managedFields);
    return lesson ?? "missing";
  } catch (error) {
    if (isDuplicate(error)) return "slug-taken";
    throw error;
  }
}

export async function deleteLesson(id: string) {
  const [deleted] = await db
    .delete(lessons)
    .where(eq(lessons.id, id))
    .returning({ id: lessons.id });
  return Boolean(deleted);
}
