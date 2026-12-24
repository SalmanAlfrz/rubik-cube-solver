import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { Pool } from "pg";
import { root } from "../scripts/lib.mjs";

test("PostgreSQL migrations preserve rows on rerun and enforce auth constraints", async () => {
  const url = process.env.STARTER_TEST_DATABASE_URL;
  assert.ok(
    url && process.env.STARTER_TEST_RUN?.startsWith("starter-pg-test-"),
    "Run npm test to create an isolated database.",
  );
  const db = new Pool({
    connectionString: url,
    max: 1,
    connectionTimeoutMillis: 5000,
  });
  try {
    await db.query('INSERT INTO "user" (id, name, email) VALUES ($1, $2, $3)', [
      "one",
      "One",
      "one@example.com",
    ]);
    await db.query(
      "INSERT INTO session (id, token, expires_at, user_id) VALUES ($1, $2, $3, $4)",
      ["session-one", "token-one", new Date(Date.now() + 60000), "one"],
    );
    await db.query(
      "INSERT INTO solve_times (duration_ms, scramble, user_id) VALUES ($1, $2, $3)",
      [42000, "R U", "one"],
    );
    await db.query(
      `INSERT INTO patterns (slug, name, category, cube_size, difficulty, description, algorithm, preview_state, order_index, created_by)
       VALUES ('uji', 'Uji', 'geometris', '3x3', 'mudah', '-', 'R', '-', 99, 'one')`,
    );
    const lesson = (await db.query("SELECT id FROM lessons LIMIT 1")).rows[0];
    const saveProgress = () =>
      db.query(
        "INSERT INTO lesson_progress (user_id, lesson_id, status) VALUES ($1, $2, 'sedang')",
        ["one", lesson.id],
      );
    await saveProgress();
    await assert.rejects(saveProgress(), { code: "23505" });
    const result = spawnSync(process.execPath, ["scripts/migrate.mjs"], {
      cwd: root,
      env: { ...process.env, DATABASE_URL: url, MIGRATION_DATABASE_URL: url },
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      (await db.query('SELECT count(*)::int AS count FROM "user"')).rows[0]
        .count,
      1,
    );
    const row = (
      await db.query(
        'SELECT email_verified, created_at FROM "user" WHERE id = $1',
        ["one"],
      )
    ).rows[0];
    assert.equal(row.email_verified, false);
    assert.ok(row.created_at instanceof Date);
    await assert.rejects(
      db.query('INSERT INTO "user" (id, name, email) VALUES ($1, $2, $3)', [
        "two",
        "Two",
        "one@example.com",
      ]),
      { code: "23505" },
    );
    await assert.rejects(
      db.query(
        "INSERT INTO session (id, token, expires_at, user_id) VALUES ($1, $2, $3, $4)",
        ["invalid", "invalid-token", new Date(), "missing"],
      ),
      { code: "23503" },
    );
    const time = (
      await db.query(
        "SELECT id, created_at FROM solve_times WHERE user_id = $1",
        ["one"],
      )
    ).rows[0];
    assert.match(time.id, /^[0-9a-f-]{36}$/);
    assert.ok(time.created_at instanceof Date);
    await assert.rejects(
      db.query(
        "INSERT INTO solve_times (duration_ms, scramble, user_id) VALUES ($1, $2, $3)",
        [1, "R", "missing"],
      ),
      { code: "23503" },
    );

    // Deleting an account removes its data, but not a pattern it added.
    await db.query('DELETE FROM "user" WHERE id = $1', ["one"]);
    for (const table of ["solve_times", "lesson_progress"])
      assert.equal(
        (await db.query(`SELECT count(*)::int AS count FROM ${table}`)).rows[0]
          .count,
        0,
      );
    assert.equal(
      (await db.query("SELECT created_by FROM patterns WHERE slug = 'uji'"))
        .rows[0].created_by,
      null,
    );
    assert.equal(
      (await db.query("SELECT count(*)::int AS count FROM session")).rows[0]
        .count,
      0,
    );

    // Seeding again adds what is missing and keeps edits.
    await db.query("DELETE FROM patterns WHERE slug = 'papan-catur'");
    await db.query("UPDATE lessons SET title = 'Diubah' WHERE slug = 'notasi'");
    const seed = (...args) =>
      spawnSync(process.execPath, ["scripts/seed.mjs", ...args], {
        cwd: root,
        env: { ...process.env, DATABASE_URL: url, MIGRATION_DATABASE_URL: url },
        encoding: "utf8",
      });
    assert.match(seed("--if-empty").stdout, /already there/);
    assert.match(seed().stdout, /Added 0 lessons and 1 patterns/);
    assert.equal(
      (await db.query("SELECT title FROM lessons WHERE slug = 'notasi'"))
        .rows[0].title,
      "Diubah",
    );
  } finally {
    await db.end();
  }
});
