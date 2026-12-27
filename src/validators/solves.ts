import { z } from "zod";
import { FACES, SIZES, sizeOf } from "@/lib/cube";
import { INPUT_MODES, SOLVE_METHODS } from "@/lib/types";
import { because } from "./common";

const cubeState = z
  .string(because("data"))
  .max(150, because("size"))
  .regex(new RegExp(`^[${FACES.join("")}]*$`), because("empty"))
  .refine((state) => sizeOf(state) !== null, because("size"));

export const solveSchema = z.strictObject({
  cubeState,
  /** Sizes without another method are solved the normal way. */
  method: z.enum(SOLVE_METHODS, because("data")).default("normal"),
});

/** The size in `?size=4`. */
export const solverSizeSchema = z.coerce
  .number()
  .pipe(z.literal(SIZES, because("size")));

export const createSolveSchema = z.strictObject({
  cubeState,
  inputMode: z.enum(INPUT_MODES, because("data")),
  moves: z.array(z.string().min(1).max(5), because("data")).max(300),
  solverVersion: z.string(because("data")).min(1).max(40),
});

export type CreateSolveInput = z.infer<typeof createSolveSchema>;
