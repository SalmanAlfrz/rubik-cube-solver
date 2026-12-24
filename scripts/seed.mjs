// Fills the Academy and the pattern library: npm run db:seed
// Adds what is missing and never changes rows that exist, so edits made in the
// app are safe. With --if-empty it leaves a table alone once it has any rows, so
// lessons that were deleted on purpose do not come back on every start.
import { Pool } from "pg";
import { lessonSeed } from "../src/db/seed/lessons.ts";
import { patternSeed } from "../src/db/seed/patterns.ts";
import { splitMoves, stateAfter } from "../src/lib/cube/index.ts";
import { loadEnvironment } from "./lib.mjs";
import { databaseError, databaseUrl } from "./postgres.mjs";

const onlyIfEmpty = process.argv.includes("--if-empty");

const lessons = lessonSeed.map((lesson, i) => ({
  slug: lesson.slug,
  title: lesson.title,
  level: lesson.level,
  summary: lesson.summary,
  content: lesson.content,
  order_index: i + 1,
  estimated_minutes: lesson.estimatedMinutes,
  is_published: true,
}));
const patterns = patternSeed.map((pattern, i) => ({
  slug: pattern.slug,
  name: pattern.name,
  category: pattern.category,
  cube_size: pattern.cubeSize,
  difficulty: pattern.difficulty,
  description: pattern.description,
  algorithm: pattern.algorithm,
  preview_state: stateAfter(
    Number(pattern.cubeSize[0]),
    splitMoves(pattern.algorithm),
  ),
  order_index: i + 1,
}));

async function fill(pool, table, rows) {
  if (onlyIfEmpty) {
    const { rowCount } = await pool.query(`SELECT 1 FROM ${table} LIMIT 1`);
    if (rowCount) return 0;
  }
  let added = 0;
  for (const row of rows) {
    const columns = Object.keys(row);
    const result = await pool.query(
      `INSERT INTO ${table} (${columns.join(", ")})
       VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")})
       ON CONFLICT (slug) DO NOTHING`,
      Object.values(row),
    );
    added += result.rowCount;
  }
  return added;
}

await loadEnvironment();
let pool;
try {
  pool = new Pool({
    connectionString: databaseUrl(
      process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL,
    ),
    max: 1,
    connectionTimeoutMillis: 5000,
  });
  pool.on("error", () => {});
  const addedLessons = await fill(pool, "lessons", lessons);
  const addedPatterns = await fill(pool, "patterns", patterns);
  console.log(
    addedLessons + addedPatterns
      ? `Added ${addedLessons} lessons and ${addedPatterns} patterns.`
      : "Lessons and patterns are already there.",
  );
} catch (error) {
  console.error(databaseError(error));
  process.exitCode = 1;
} finally {
  await pool?.end();
}
