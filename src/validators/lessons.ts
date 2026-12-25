import { z } from "zod";
import { parseLesson } from "@/lib/lesson-content";
import { LEVELS, PROGRESS } from "@/lib/types";
import { because, someOf, text, wholeNumber } from "./common";

export const slugSchema = text(80).regex(
  /^[a-z0-9]+(-[a-z0-9]+)*$/,
  because("slug"),
);

export const createLessonSchema = z.strictObject({
  title: text(120),
  slug: slugSchema,
  level: z.enum(LEVELS, because("unknown")),
  orderIndex: wholeNumber(1, 9999),
  estimatedMinutes: wholeNumber(1, 600),
  summary: text(300),
  content: text(50_000).superRefine((content, context) => {
    for (const problem of parseLesson(content).problems)
      context.addIssue({
        code: "custom",
        message: because("lesson"),
        params: { problem },
      });
  }),
  isPublished: z.boolean(because("data")),
});
export const updateLessonSchema = someOf(createLessonSchema);
export const progressSchema = z.strictObject({
  status: z.enum(PROGRESS, because("data")),
});

export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;
