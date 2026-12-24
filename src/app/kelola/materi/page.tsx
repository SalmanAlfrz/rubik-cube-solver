import type { Metadata } from "next";
import { LessonManager } from "@/components/manage/lesson-manager";
import { listAllLessons } from "@/lib/placeholder";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Kelola materi" };

export default async function ManageLessonsPage() {
  await requirePermission({ lessons: ["manage"] }, "/kelola/materi");
  return <LessonManager lessons={await listAllLessons()} />;
}
