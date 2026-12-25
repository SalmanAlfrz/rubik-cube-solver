import { z } from "zod";
import { splitMoves, unknownMove } from "@/lib/cube";
import { because, text, wholeNumber } from "./common";

export const createTimeSchema = z.strictObject({
  durationMs: wholeNumber(1, 3_600_000),
  scramble: text(200).refine(
    (value) => unknownMove(splitMoves(value), 3) === null,
    because("data"),
  ),
});

export type CreateTimeInput = z.infer<typeof createTimeSchema>;
