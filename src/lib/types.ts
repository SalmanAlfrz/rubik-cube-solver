import type { CubeSize } from "@/lib/cube";

export const LEVELS = ["dasar", "menengah", "lanjut"] as const;
export type Level = (typeof LEVELS)[number];
export const CATEGORIES = ["geometris", "gambar", "huruf"] as const;
export type Category = (typeof CATEGORIES)[number];
export const DIFFICULTIES = ["mudah", "sedang", "sulit"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const PROGRESS = ["belum", "sedang", "selesai"] as const;
export type ProgressStatus = (typeof PROGRESS)[number];
export const INPUT_MODES = ["manual", "camera"] as const;
export type InputMode = (typeof INPUT_MODES)[number];
/** Only outer turns, or also M: the layer between left and right. */
export const SOLVE_METHODS = ["normal", "m-slice"] as const;
export type SolveMethod = (typeof SOLVE_METHODS)[number];

export type LessonSummary = {
  slug: string;
  title: string;
  level: Level;
  summary: string;
  estimatedMinutes: number;
  /** Null for guests: they have no progress to show. */
  status: ProgressStatus | null;
};
export type Lesson = LessonSummary & { content: string };

export type Pattern = {
  slug: string;
  name: string;
  category: Category;
  cubeSize: CubeSize;
  difficulty: Difficulty;
  description: string;
  algorithm: string;
};

export type SavedSolve = {
  id: string;
  cubeSize: CubeSize;
  inputMode: InputMode;
  cubeState: string;
  moves: string[];
  createdAt: string;
};

export type SolveTime = {
  id: string;
  durationMs: number;
  scramble: string;
  createdAt: string;
};

export type TimeSummary = {
  count: number;
  bestMs: number | null;
  /** The latest attempts, oldest first. */
  recent: SolveTime[];
};

export type ManagedLesson = Omit<Lesson, "status"> & {
  id: string;
  orderIndex: number;
  isPublished: boolean;
};
export type ManagedPattern = Pattern & { id: string; orderIndex: number };
