import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";
import {
  applyMoves,
  isSolved,
  scramble,
  stateAfter,
} from "../src/lib/cube/index.ts";
import { headers, setRole, signUp } from "./helpers";

const lesson = {
  title: "Materi uji",
  slug: "materi-uji",
  level: "lanjut",
  orderIndex: 50,
  estimatedMinutes: 5,
  summary: "Hanya untuk tes.",
  content: "Isi materi.",
  isPublished: false,
};
const pattern = {
  name: "Pola uji",
  algorithm: "R2 L2",
  category: "geometris",
  difficulty: "mudah",
  cubeSize: 3,
  description: "Hanya untuk tes.",
};

async function messageOf(response: {
  json: () => Promise<{
    error: { message: string; details?: { message: string }[] };
  }>;
}) {
  const { error } = await response.json();
  return error.details?.[0]?.message ?? error.message;
}

test.describe("guests", () => {
  test("get a working solution for every cube size", async ({ request }) => {
    for (const size of [3, 2, 4, 5] as const) {
      const cubeState = stateAfter(size, scramble(size));
      const response = await request.post("/api/solve", {
        headers,
        data: { cubeState },
      });
      expect(response.status()).toBe(200);
      const { data } = await response.json();
      expect(isSolved(applyMoves(cubeState, size, data.moves), size)).toBe(
        true,
      );
      expect(data.moveCount).toBe(data.moves.length);
    }
  });

  test("choose between a regular solution and one with M", async ({
    request,
  }) => {
    const solve = (cubeState: string, method: string) =>
      request.post("/api/solve", { headers, data: { cubeState, method } });
    const cubeState = stateAfter(3, scramble(3));
    for (const [method, turns] of [
      ["normal", /^[URFDLB][2']?$/],
      ["m-slice", /^[URFDLBM][2']?$/],
    ] as const) {
      const response = await solve(cubeState, method);
      expect(response.status()).toBe(200);
      const { moves } = (await response.json()).data;
      expect(isSolved(applyMoves(cubeState, 3, moves), 3)).toBe(true);
      expect(moves.every((move: string) => turns.test(move))).toBe(true);
    }
    expect((await solve(cubeState, "x-slice")).status()).toBe(422);
    // Other sizes have one method, and use it whatever is asked for.
    const small = await solve(stateAfter(2, scramble(2)), "m-slice");
    expect((await small.json()).data.solverVersion).toMatch(/^2x2/);
  });

  test("get the solver ready ahead of time", async ({ request }) => {
    const ready = await request.get("/api/solve?size=3");
    expect(ready.status()).toBe(204);
    for (const size of ["", "?size=", "?size=6"])
      expect((await request.get(`/api/solve${size}`)).status()).toBe(422);
  });

  test("are told what is wrong with an impossible cube", async ({
    request,
  }) => {
    const solved = stateAfter(3, []);
    // Two edges trade places.
    const list = [...solved];
    [list[19], list[37]] = [list[37], list[19]];
    for (const [cubeState, expected] of [
      [list.join(""), /tertukar/],
      [`R${solved.slice(1)}`, /merah 10/],
      ["U".repeat(54), /putih 54/],
      [solved.slice(1), /Ukuran rubik/],
      ["", /Ukuran rubik/],
    ] as const) {
      const response = await request.post("/api/solve", {
        headers,
        data: { cubeState },
      });
      expect(response.status()).toBe(422);
      expect(await messageOf(response)).toMatch(expected);
    }
    const foreign = await request.post("/api/solve", {
      headers: { Origin: "https://untrusted.example" },
      data: { cubeState: solved },
    });
    expect(foreign.status()).toBe(403);
  });

  test("read lessons and patterns, but have no history", async ({
    request,
  }) => {
    const lessons = (await (await request.get("/api/lessons")).json()).data;
    expect(lessons.length).toBeGreaterThanOrEqual(9);
    expect(lessons[0]).toMatchObject({ slug: "bagian-rubik", status: null });
    const patterns = (await (await request.get("/api/patterns")).json()).data;
    expect(patterns.length).toBeGreaterThanOrEqual(11);
    expect(patterns[0]).toMatchObject({ slug: "papan-catur", cubeSize: 3 });

    for (const [method, url] of [
      ["GET", "/api/solves"],
      ["POST", "/api/solves"],
      ["DELETE", `/api/solves/${randomUUID()}`],
      ["GET", "/api/times"],
      ["POST", "/api/times"],
      ["PUT", "/api/lessons/notasi/progress"],
      ["GET", "/api/admin/lessons"],
      ["POST", "/api/admin/patterns"],
      ["DELETE", `/api/admin/lessons/${randomUUID()}`],
    ]) {
      const response = await request.fetch(url, { method, headers });
      expect(response.status(), `${method} ${url}`).toBe(401);
    }
  });
});

test.describe("accounts", () => {
  let owner: APIRequestContext;
  let other: APIRequestContext;
  let otherEmail: string;

  test.beforeAll(async ({ playwright, baseURL }) => {
    owner = await playwright.request.newContext({ baseURL });
    other = await playwright.request.newContext({ baseURL });
    await signUp(owner, "Pemilik");
    otherEmail = await signUp(other, "Orang lain");
  });
  test.afterAll(async () => {
    await owner.dispose();
    await other.dispose();
  });

  test("keep their own solutions private", async () => {
    const cubeState = stateAfter(3, ["R", "U"]);
    const data = {
      cubeState,
      inputMode: "camera",
      moves: ["U'", "R'"],
      solverVersion: "uji",
    };
    const wrong = await owner.post("/api/solves", {
      headers,
      data: { ...data, moves: ["U'"] },
    });
    expect(wrong.status()).toBe(422);
    const created = await owner.post("/api/solves", { headers, data });
    expect(created.status()).toBe(201);
    const { id } = (await created.json()).data;

    expect((await (await owner.get("/api/solves")).json()).data).toMatchObject([
      { id, cubeSize: 3, inputMode: "camera", cubeState, moves: ["U'", "R'"] },
    ]);
    expect((await (await other.get("/api/solves")).json()).data).toEqual([]);
    expect((await other.get(`/api/solves/${id}`)).status()).toBe(404);
    expect(
      (await other.delete(`/api/solves/${id}`, { headers })).status(),
    ).toBe(404);
    expect(
      (
        await owner.delete(`/api/solves/${id}`, {
          headers: { Origin: "https://untrusted.example" },
        })
      ).status(),
    ).toBe(403);
    expect(
      (await owner.delete(`/api/solves/${id}`, { headers })).status(),
    ).toBe(204);
    expect((await owner.get(`/api/solves/${id}`)).status()).toBe(404);
  });

  test("keep their own times, with the best one", async () => {
    const save = (durationMs: unknown) =>
      owner.post("/api/times", {
        headers,
        data: { durationMs, scramble: "R U R' F2" },
      });
    const ids: string[] = [];
    for (const ms of [52_000, 41_250, 47_100]) {
      const response = await save(ms);
      expect(response.status()).toBe(201);
      ids.push((await response.json()).data.id);
    }
    expect((await save(0)).status()).toBe(422);
    expect((await save("10")).status()).toBe(422);
    const summary = (await (await owner.get("/api/times")).json()).data;
    expect(summary).toMatchObject({ count: 3, bestMs: 41_250 });
    expect(summary.recent.map((t: { id: string }) => t.id)).toEqual(ids);

    expect((await (await other.get("/api/times")).json()).data.count).toBe(0);
    expect(
      (await other.delete(`/api/times/${ids[0]}`, { headers })).status(),
    ).toBe(404);
    expect(
      (await owner.delete(`/api/times/${ids[1]}`, { headers })).status(),
    ).toBe(204);
    expect((await (await owner.get("/api/times")).json()).data.bestMs).toBe(
      47_100,
    );
  });

  test("keep their own progress", async () => {
    const statusOf = async (client: APIRequestContext) =>
      (await (await client.get("/api/lessons")).json()).data.find(
        (l: { slug: string }) => l.slug === "notasi",
      ).status;
    const save = (slug: string, status: string) =>
      owner.put(`/api/lessons/${slug}/progress`, { headers, data: { status } });
    expect(await statusOf(owner)).toBe("belum");
    expect((await save("notasi", "sedang")).status()).toBe(200);
    expect((await save("notasi", "selesai")).status()).toBe(200);
    expect(await statusOf(owner)).toBe("selesai");
    expect(await statusOf(other)).toBe("belum");
    expect((await save("notasi", "hampir")).status()).toBe(422);
    expect((await save("tidak-ada", "selesai")).status()).toBe(404);
  });

  test("need the admin role to manage lessons and patterns", async () => {
    const admin = other;
    const create = () =>
      admin.post("/api/admin/lessons", { headers, data: lesson });
    expect((await create()).status()).toBe(403);
    expect((await admin.get("/api/admin/patterns")).status()).toBe(403);

    await setRole(otherEmail, "admin");
    // The check reads the stored role, so the existing session is enough.
    const created = await create();
    expect(created.status()).toBe(201);
    const { id } = (await created.json()).data;
    expect((await create()).status()).toBe(409);

    // Drafts stay hidden until they are published.
    expect((await owner.get("/api/lessons/materi-uji")).status()).toBe(404);
    const patch = (data: object) =>
      admin.patch(`/api/admin/lessons/${id}`, { headers, data });
    expect((await patch({ isPublished: true })).status()).toBe(200);
    expect((await owner.get("/api/lessons/materi-uji")).status()).toBe(200);
    expect((await patch({ slug: "notasi" })).status()).toBe(409);
    expect((await patch({})).status()).toBe(422);
    const broken = await patch({ content: "Teks\n\n:::peraga\njudul: X" });
    expect(broken.status()).toBe(422);
    expect(await messageOf(broken)).toMatch(/^Isi materi baris \d+: /);
    expect(
      (await admin.delete(`/api/admin/lessons/${id}`, { headers })).status(),
    ).toBe(204);

    const addPattern = async (data: object) =>
      admin.post("/api/admin/patterns", {
        headers,
        data: { ...pattern, ...data },
      });
    const unknown = await addPattern({ algorithm: "R Q" });
    expect(unknown.status()).toBe(422);
    expect(await messageOf(unknown)).toContain("Q");
    const first = (await (await addPattern({})).json()).data;
    const second = (await (await addPattern({})).json()).data;
    expect([first.slug, second.slug]).toEqual(["pola-uji", "pola-uji-2"]);
    expect(second.orderIndex).toBe(first.orderIndex + 1);
    const renamed = await admin.patch(`/api/admin/patterns/${first.id}`, {
      headers,
      data: { ...pattern, name: "Nama baru", algorithm: "(R2 L2) U2" },
    });
    expect((await renamed.json()).data).toMatchObject({
      name: "Nama baru",
      slug: "pola-uji",
      algorithm: "R2 L2 U2",
    });
    for (const { id } of [first, second])
      expect(
        (await admin.delete(`/api/admin/patterns/${id}`, { headers })).status(),
      ).toBe(204);

    await setRole(otherEmail, "user");
    expect((await admin.get("/api/admin/lessons")).status()).toBe(403);
  });
});
