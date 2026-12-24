import { z } from "zod";
import { splitMoves, unknownMove } from "@/lib/cube";
import { text, wholeNumber } from "./common";

export const createTimeSchema = z.strictObject({
  durationMs: wholeNumber("Waktu", 1, 3_600_000),
  scramble: text("Acakan", 200).refine(
    (value) => unknownMove(splitMoves(value), 3) === null,
    "Acakan berisi gerakan yang tidak dikenal.",
  ),
});

export type CreateTimeInput = z.infer<typeof createTimeSchema>;
