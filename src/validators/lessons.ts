import { z } from "zod";
import { parseLesson } from "@/lib/lesson-content";
import { LEVELS, PROGRESS } from "@/lib/types";
import { someOf, text, wholeNumber } from "./common";

export const slugSchema = text("Alamat halaman", 80).regex(
  /^[a-z0-9]+(-[a-z0-9]+)*$/,
  "Alamat halaman hanya boleh berisi huruf kecil, angka, dan tanda hubung.",
);

export const createLessonSchema = z.strictObject({
  title: text("Judul", 120),
  slug: slugSchema,
  level: z.enum(LEVELS, "Tingkat tidak dikenal."),
  orderIndex: wholeNumber("Urutan", 1, 9999),
  estimatedMinutes: wholeNumber("Perkiraan waktu", 1, 600),
  summary: text("Ringkasan", 300),
  content: text("Isi materi", 50_000).superRefine((content, context) => {
    for (const { line, message } of parseLesson(content).problems)
      context.addIssue({
        code: "custom",
        message: `Isi materi baris ${line}: ${message}`,
      });
  }),
  isPublished: z.boolean("Status tayang tidak dikenal."),
});
export const updateLessonSchema = someOf(createLessonSchema);
export const progressSchema = z.strictObject({
  status: z.enum(PROGRESS, "Status belajar tidak dikenal."),
});

export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;
