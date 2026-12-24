import "server-only";
import { and, count, desc, eq, min } from "drizzle-orm";
import { db } from "@/db";
import { solveTimes } from "@/db/schema";
import type { SolveTime, TimeSummary } from "@/lib/types";
import type { CreateTimeInput } from "@/validators/times";

/** How many attempts the chart and the table show. */
const RECENT_LIMIT = 100;

const fields = {
  id: solveTimes.id,
  durationMs: solveTimes.durationMs,
  scramble: solveTimes.scramble,
  createdAt: solveTimes.createdAt,
};
type Row = Pick<typeof solveTimes.$inferSelect, keyof typeof fields>;

const toTime = (row: Row): SolveTime => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
});

export async function getTimeSummary(userId: string): Promise<TimeSummary> {
  const own = eq(solveTimes.userId, userId);
  const [[total], recent] = await Promise.all([
    db
      .select({ count: count(), bestMs: min(solveTimes.durationMs) })
      .from(solveTimes)
      .where(own),
    db
      .select(fields)
      .from(solveTimes)
      .where(own)
      .orderBy(desc(solveTimes.createdAt), desc(solveTimes.id))
      .limit(RECENT_LIMIT),
  ]);
  return { ...total, recent: recent.map(toTime).reverse() };
}

export async function createTime(
  userId: string,
  input: CreateTimeInput,
): Promise<SolveTime> {
  const [row] = await db
    .insert(solveTimes)
    .values({ userId, ...input })
    .returning(fields);
  return toTime(row);
}

export async function deleteTime(userId: string, id: string) {
  const [deleted] = await db
    .delete(solveTimes)
    .where(and(eq(solveTimes.id, id), eq(solveTimes.userId, userId)))
    .returning({ id: solveTimes.id });
  return Boolean(deleted);
}
