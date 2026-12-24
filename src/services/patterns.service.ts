import "server-only";
import { asc, eq, like, max, or } from "drizzle-orm";
import { db } from "@/db";
import { patterns } from "@/db/schema";
import { splitMoves, stateAfter, type CubeSize } from "@/lib/cube";
import { slugify } from "@/lib/slug";
import type { ManagedPattern, Pattern } from "@/lib/types";
import type { PatternInput } from "@/validators/patterns";

const fields = {
  slug: patterns.slug,
  name: patterns.name,
  category: patterns.category,
  cubeSize: patterns.cubeSize,
  difficulty: patterns.difficulty,
  description: patterns.description,
  algorithm: patterns.algorithm,
};
const managedFields = {
  ...fields,
  id: patterns.id,
  orderIndex: patterns.orderIndex,
};
const inOrder = [asc(patterns.orderIndex), asc(patterns.name)];

/** The table says "3x3"; the app counts with 3. */
const withSize = <T extends { cubeSize: string }>(row: T) => ({
  ...row,
  cubeSize: Number(row.cubeSize[0]) as CubeSize,
});

export async function listPatterns(): Promise<Pattern[]> {
  const rows = await db
    .select(fields)
    .from(patterns)
    .orderBy(...inOrder);
  return rows.map(withSize);
}

export async function getPattern(slug: string): Promise<Pattern | null> {
  const [row] = await db
    .select(fields)
    .from(patterns)
    .where(eq(patterns.slug, slug))
    .limit(1);
  return row ? withSize(row) : null;
}

// --- Managing patterns ------------------------------------------------------
// Only call these behind a check for { patterns: ["manage"] }.

export async function listAllPatterns(): Promise<ManagedPattern[]> {
  const rows = await db
    .select(managedFields)
    .from(patterns)
    .orderBy(...inOrder);
  return rows.map(withSize);
}

const toRow = ({ cubeSize, ...input }: PatternInput) => ({
  ...input,
  cubeSize: `${cubeSize}x${cubeSize}`,
  previewState: stateAfter(cubeSize, splitMoves(input.algorithm)),
});

/** Adds a pattern at the end. Its page address comes from the name. */
export async function createPattern(
  userId: string,
  input: PatternInput,
): Promise<ManagedPattern> {
  return db.transaction(async (tx) => {
    // Two admins saving at once wait for each other instead of clashing.
    await tx.execute("LOCK TABLE patterns IN SHARE ROW EXCLUSIVE MODE");
    const base = slugify(input.name).slice(0, 70);
    const taken = new Set(
      (
        await tx
          .select({ slug: patterns.slug })
          .from(patterns)
          .where(or(eq(patterns.slug, base), like(patterns.slug, `${base}-%`)))
      ).map((row) => row.slug),
    );
    let slug = base;
    for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
    const [last] = await tx
      .select({ order: max(patterns.orderIndex) })
      .from(patterns);
    const [row] = await tx
      .insert(patterns)
      .values({
        ...toRow(input),
        slug,
        orderIndex: (last.order ?? 0) + 1,
        createdBy: userId,
      })
      .returning(managedFields);
    return withSize(row);
  });
}

/** The page address stays the same, so shared links keep working. */
export async function updatePattern(
  id: string,
  input: PatternInput,
): Promise<ManagedPattern | null> {
  const [row] = await db
    .update(patterns)
    .set(toRow(input))
    .where(eq(patterns.id, id))
    .returning(managedFields);
  return row ? withSize(row) : null;
}

export async function deletePattern(id: string) {
  const [deleted] = await db
    .delete(patterns)
    .where(eq(patterns.id, id))
    .returning({ id: patterns.id });
  return Boolean(deleted);
}
