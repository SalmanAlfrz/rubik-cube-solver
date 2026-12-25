import { z } from "zod";
import { isCubeSize, splitMoves, unknownMove, type CubeSize } from "@/lib/cube";
import { slugify } from "@/lib/slug";
import { CATEGORIES, DIFFICULTIES } from "@/lib/types";
import { because, text } from "./common";

const cubeSize = z.custom<CubeSize>(
  (value) => typeof value === "number" && isCubeSize(value),
  because("size"),
);

/** An algorithm only makes sense for its size, so both always come together. */
export const patternSchema = z
  .strictObject({
    name: text(80).refine((name) => slugify(name) !== "", because("name")),
    algorithm: text(400).transform((value) => splitMoves(value).join(" ")),
    category: z.enum(CATEGORIES, because("unknown")),
    difficulty: z.enum(DIFFICULTIES, because("unknown")),
    cubeSize,
    description: text(500),
  })
  .superRefine(({ algorithm, cubeSize }, context) => {
    const move = unknownMove(algorithm.split(" "), cubeSize);
    if (algorithm && !move) return;
    context.addIssue({
      code: "custom",
      path: ["algorithm"],
      message: because(move ? "move" : "required"),
      params: { move },
    });
  });

export type PatternInput = z.infer<typeof patternSchema>;
