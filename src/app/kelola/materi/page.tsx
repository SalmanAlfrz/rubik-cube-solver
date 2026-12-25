import { LessonManager } from "@/components/manage/lesson-manager";
import { pageTitle } from "@/i18n/server";
import { requirePermission } from "@/lib/session";
import { listAllLessons } from "@/services/lessons.service";

export const generateMetadata = pageTitle((m) => m.manage.lessonsTitle);

export default async function ManageLessonsPage() {
  await requirePermission({ lessons: ["manage"] }, "/kelola/materi");
  return <LessonManager lessons={await listAllLessons()} />;
}
