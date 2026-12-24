import { z } from "zod";
import { isCubeSize, splitMoves, unknownMove, type CubeSize } from "@/lib/cube";
import { slugify } from "@/lib/slug";
import { CATEGORIES, DIFFICULTIES } from "@/lib/types";
import { text } from "./common";

const cubeSize = z.custom<CubeSize>(
  (value) => typeof value === "number" && isCubeSize(value),
  "Ukuran kubus tidak dikenal.",
);

/** An algorithm only makes sense for its size, so both always come together. */
export const patternSchema = z
  .strictObject({
    name: text("Nama pola", 80).refine(
      (name) => slugify(name) !== "",
      "Nama pola perlu setidaknya satu huruf atau angka.",
    ),
    algorithm: text("Algoritma", 400).transform((value) =>
      splitMoves(value).join(" "),
    ),
    category: z.enum(CATEGORIES, "Kategori tidak dikenal."),
    difficulty: z.enum(DIFFICULTIES, "Tingkat kesulitan tidak dikenal."),
    cubeSize,
    description: text("Penjelasan", 500),
  })
  .superRefine(({ algorithm, cubeSize }, context) => {
    const unknown = unknownMove(algorithm.split(" "), cubeSize);
    if (algorithm && !unknown) return;
    context.addIssue({
      code: "custom",
      path: ["algorithm"],
      message: unknown
        ? `Gerakan ${unknown} tidak dikenal di kubus ${cubeSize}x${cubeSize}.`
        : "Algoritma belum diisi.",
    });
  });

export type PatternInput = z.infer<typeof patternSchema>;
