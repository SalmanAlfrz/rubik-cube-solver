// Stand-in data until the pages read the database.
import { lessonSeed } from "@/db/seed/lessons";
import { patternSeed } from "@/db/seed/patterns";
import { invertMoves, scramble, stateAfter, type CubeSize } from "@/lib/cube";
import type {
  Lesson,
  ManagedLesson,
  ManagedPattern,
  Pattern,
  SavedSolve,
  TimeSummary,
} from "@/lib/types";

export const lessons: Lesson[] = lessonSeed.map((l) => ({
  ...l,
  status: null,
}));
export const patterns: Pattern[] = patternSeed.map((p) => ({
  ...p,
  cubeSize: Number(p.cubeSize[0]) as CubeSize,
}));

export const listAllLessons = async (): Promise<ManagedLesson[]> =>
  lessonSeed.map((l, i) => ({
    ...l,
    id: l.slug,
    orderIndex: i + 1,
    isPublished: true,
  }));
export const listAllPatterns = async (): Promise<ManagedPattern[]> =>
  patterns.map((p, i) => ({ ...p, id: p.slug, orderIndex: i + 1 }));

const day = (n: number) =>
  new Date(Date.UTC(2026, 11, 1 + Math.floor(n / 3), 5, n * 7)).toISOString();
const solves: SavedSolve[] = [3, 2, 4].map((n, i) => {
  const mix = scramble(n as CubeSize);
  return {
    id: `s${i + 1}`,
    cubeSize: n as CubeSize,
    inputMode: i === 1 ? "camera" : "manual",
    cubeState: stateAfter(n as CubeSize, mix),
    moves: invertMoves(mix),
    createdAt: day(20 - i * 5),
  };
});
export const listSolves = async (user: string) => (user ? solves : []);
export const getSolve = async (user: string, id: string) =>
  user ? solves.find((s) => s.id === id) : undefined;
export const getTimeSummary = async (user: string): Promise<TimeSummary> => {
  const recent = Array.from({ length: 34 }, (_, i) => ({
    id: String(i),
    durationMs: Math.round(74000 - i * 620 + Math.sin(i * 2.3) * 6000),
    scramble: "",
    createdAt: day(i),
  }));
  return user
    ? {
        count: recent.length,
        bestMs: Math.min(...recent.map((t) => t.durationMs)),
        recent,
      }
    : { count: 0, bestMs: null, recent: [] };
};
