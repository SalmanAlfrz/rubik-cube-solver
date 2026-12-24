import type { Metadata } from "next";
import { LessonManager } from "@/components/manage/lesson-manager";
import { requirePermission } from "@/lib/session";
import { listAllLessons } from "@/services/lessons.service";

export const metadata: Metadata = { title: "Kelola materi" };

export default async function ManageLessonsPage() {
  await requirePermission({ lessons: ["manage"] }, "/kelola/materi");
  return <LessonManager lessons={await listAllLessons()} />;
}
