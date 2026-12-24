import { z } from "zod";
import { FACES, sizeOf } from "@/lib/cube";
import { INPUT_MODES } from "@/lib/types";

const cubeState = z
  .string("Isi warna kubusnya dulu.")
  .max(150, "Ukuran kubus tidak dikenal.")
  .regex(new RegExp(`^[${FACES.join("")}]*$`), "Isi semua stiker dulu.")
  .refine((state) => sizeOf(state) !== null, "Ukuran kubus tidak dikenal.");

export const solveSchema = z.strictObject({ cubeState });

export const createSolveSchema = z.strictObject({
  cubeState,
  inputMode: z.enum(INPUT_MODES, "Cara mengisi warna tidak dikenal."),
  moves: z
    .array(z.string().min(1).max(5), "Langkah solusinya tidak ada.")
    .max(300, "Langkah solusinya terlalu banyak."),
  solverVersion: z.string("Versi solver tidak ada.").min(1).max(40),
});

export type CreateSolveInput = z.infer<typeof createSolveSchema>;
