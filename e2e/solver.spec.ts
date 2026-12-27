import { expect, test, type Page } from "@playwright/test";
import { id as text } from "../src/i18n/messages/id.ts";
import {
  COLORS,
  FACES,
  FILL_ORDER,
  SIZES,
  faceStart,
  scramble,
  stateAfter,
  type Face,
} from "../src/lib/cube/index.ts";
import {
  nextTurn,
  placesOn,
  turnPose,
  type Pose,
  type Turn,
} from "../src/lib/scan-cube.ts";
import { open, reload } from "./helpers.ts";

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("main").getByRole("button", { name });
const palette = (page: Page) =>
  page.getByRole("group", { name: /Pilih warna untuk stiker/ });
const side = (state: string, face: Face, n = 3) =>
  state.slice(faceStart(n, face), faceStart(n, face) + n * n);

/** Right after the server starts, the solver still builds its tables. */
const SOLVING = { timeout: 20_000 };

/** Jumps to the last step and plays it, which must leave a solved cube. */
async function playToEnd(page: Page) {
  await expect(
    page.getByRole("heading", { name: /Selesai dalam \d+ langkah/ }),
  ).toBeVisible(SOLVING);
  await page
    .getByRole("list", { name: "Semua langkah" })
    .getByRole("button")
    .last()
    .click();
  await button(page, "Maju satu langkah").click();
  await expect(
    page.getByRole("heading", { name: "Rubikmu selesai" }),
  ).toBeVisible();
}

test("the solution waits until the cube is held the right way", async ({
  page,
}) => {
  await open(page, `/solusi?rubik=${stateAfter(3, ["R", "L'"])}`);
  const start = button(page, text.solution.begin);
  await expect(start).toBeVisible(SOLVING);
  const labels = page.locator(".stage .hold-tag");
  await expect(labels).toHaveText([
    text.cube.whiteOnTop,
    text.cube.greenInFront,
  ]);
  // The labels stay on their stickers when the cube is turned around.
  await expect(labels.first()).toHaveCSS("opacity", "1");
  await expect(labels.last()).toHaveCSS("opacity", "1");
  await page.locator(".stage-view").focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowRight");
  await expect(labels.last()).toHaveCSS("opacity", "0");
  await expect(labels.first()).toHaveCSS("opacity", "1");
  await button(page, text.cube.resetView).click();
  await expect(labels.last()).toHaveCSS("opacity", "1");

  // Nothing plays by itself, not even after the button.
  const now = page.getByRole("heading", { name: "Langkah 1 dari 2" });
  await expect(now).toHaveCount(0);
  await start.click();
  await expect(now).toBeVisible();
  await expect(labels).toHaveCount(0);
  await page.waitForTimeout(1200);
  await expect(now).toBeVisible();
  await expect(button(page, text.cube.play)).toBeVisible();
  const reminder = page.getByRole("main").getByRole("listitem");
  await expect(
    reminder.filter({ hasText: text.cube.greenInFront }),
  ).toBeVisible();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("heading", { name: text.solution.finished }),
  ).toBeVisible();

  // M moves the centers, so the colors would be wrong after it.
  await open(
    page,
    `/solusi?rubik=${stateAfter(3, ["R", "L'", "U"])}&rumus=m-slice`,
  );
  await expect(start).toBeVisible(SOLVING);
  const steps = page.getByRole("list", { name: "Semua langkah" });
  await expect(steps.getByRole("button")).toHaveCount(2);
  await steps.getByRole("button").first().click();
  const green = reminder.filter({ hasText: text.cube.greenInFront });
  await expect(green).toBeVisible();
  const m = await steps.getByRole("button").allInnerTexts();
  await steps.getByRole("button").last().click();
  await expect(green).toHaveCount(m[0].startsWith("M") ? 0 : 1);
});

test("a 3x3 can be solved with M, and that choice stays", async ({ page }) => {
  // Two turns that M does in one.
  await open(page, `/solusi?rubik=${stateAfter(3, ["R", "L'"])}`);
  const steps = page.getByRole("list", { name: "Semua langkah" });
  await expect(steps.getByRole("button")).toHaveCount(2, SOLVING);
  await button(page, "M slice").click();
  await expect(steps.getByRole("button")).toHaveText(["M'"], SOLVING);
  await expect(button(page, "M slice")).toBeFocused();
  await expect(page).toHaveURL(/&rumus=m-slice$/);
  await playToEnd(page);

  await reload(page);
  await expect(steps.getByRole("button")).toHaveText(["M'"], SOLVING);
  await button(page, "Biasa").click();
  await expect(steps.getByRole("button")).toHaveCount(2, SOLVING);
  await expect(page).not.toHaveURL(/rumus/);

  // The 2x2 has no middle layer.
  await open(page, `/solusi?rubik=${stateAfter(2, ["R"])}`);
  await expect(steps.getByRole("button")).toHaveCount(1, SOLVING);
  await expect(button(page, "M slice")).toHaveCount(0);
});

test("a guest copies a cube by hand and follows the steps", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const state = stateAfter(3, scramble(3));
  await open(page, "/");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Isi warna rubik" })
    .click();
  await expect(page).toHaveURL(/\/isi-warna/);

  for (const [i, face] of FILL_ORDER.entries()) {
    await expect(page.locator("#side-name")).toContainText(text.side[face]);
    const colors = [...side(state, face)].filter((_, j) => j !== 4) as Face[];
    for (const color of colors)
      // The first side by clicking, the others with the letter keys.
      if (i === 0)
        await palette(page)
          .getByRole("button", { name: text.color[color] })
          .click();
      else await page.keyboard.press(text.letter[color]);
    if (i < 5) await button(page, /^Lanjut ke sisi/).click();
  }
  await expect(page.getByText("6 dari 6 sisi selesai")).toBeVisible();

  // A refresh keeps the work.
  await reload(page);
  await expect(page.getByText("6 dari 6 sisi selesai")).toBeVisible();
  await button(page, "Selesaikan").click();
  await expect(page).toHaveURL(`/solusi?rubik=${state}`, SOLVING);
  await playToEnd(page);
  await expect(
    page.getByRole("link", { name: "Masuk untuk menyimpan" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("a wrong sticker is explained instead of solved", async ({ page }) => {
  await open(page, "/isi-warna");
  await button(page, "Selesaikan").click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "belum lengkap",
  );
  await button(page, "Isi dengan rubik acak").click();
  await expect(page.getByText("6 dari 6 sisi selesai")).toBeVisible();
  const sticker = button(page, /^Baris 1 kolom 1,/);
  const name = await sticker.getAttribute("aria-label");
  await sticker.click();
  const other = name?.includes("merah") ? "biru" : "merah";
  await palette(page).getByRole("button", { name: other }).click();
  await button(page, "Selesaikan").click();
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toContainText(`Jumlah warnanya belum pas: ${other} 10`);
  await expect(page).toHaveURL(/\/isi-warna/);
  // Undo repairs it.
  await button(page, "Urungkan").click();
  await button(page, "Selesaikan").click();
  await expect(page).toHaveURL(/\/solusi/, SOLVING);
});

test("filled-in colors survive another size or an accidental reset", async ({
  page,
}) => {
  const draft = () =>
    page.evaluate(() => JSON.parse(sessionStorage.getItem("rubik:draft")!));
  await open(page, "/isi-warna");
  await button(page, "Isi dengan rubik acak").click();
  await expect(page.getByText("6 dari 6 sisi selesai")).toBeVisible();
  const { state } = await draft();
  for (const name of ["2x2", "Kosongkan semua", "Isi dengan rubik acak"]) {
    await button(page, name).click();
    await expect.poll(async () => (await draft()).state).not.toBe(state);
    await button(page, "Urungkan").click();
    await expect.poll(draft).toMatchObject({ size: 3, state });
  }
  // The message brings back the cube, also after painting on.
  await button(page, "4x4").click();
  await page.keyboard.press(text.letter.R);
  await page
    .getByRole("region", { name: /Pemberitahuan/ })
    .getByRole("listitem")
    .filter({ hasText: "Ukuran diganti ke 4x4" })
    .getByRole("button", { name: "Urungkan" })
    .click();
  await expect.poll(draft).toMatchObject({ size: 3, state });
});

test("the cube comes back after the phone took 3D away", async ({ page }) => {
  await open(page, "/isi-warna");
  const canvas = page.locator(".mirror canvas");
  await expect(canvas).toBeVisible();
  // An empty canvas makes a much smaller picture than a cube.
  const shot = async () => (await canvas.screenshot()).length;
  await expect.poll(shot).toBeGreaterThan(8000);
  const before = await shot();
  // Given back only after the empty canvas was seen, however slow the computer.
  const lose = await canvas.evaluateHandle((el: HTMLCanvasElement) =>
    el.getContext("webgl2")!.getExtension("WEBGL_lose_context")!,
  );
  await lose.evaluate((extension) => extension.loseContext());
  await expect.poll(shot).toBeLessThan(before * 0.6);
  await lose.evaluate((extension) => extension.restoreContext());
  await expect.poll(shot).toBeGreaterThan(before * 0.9);
});

for (const size of [2, 4, 5])
  test(`a ${size}x${size} cube is solved too`, async ({ page }) => {
    await open(page, "/isi-warna");
    await button(page, `${size}x${size}`).click();
    await button(page, "Isi dengan rubik acak").click();
    await button(page, "Selesaikan").click();
    await playToEnd(page);
  });

test("an address with an impossible cube leads back to the colors", async ({
  page,
}) => {
  await open(page, "/solusi?rubik=UUU");
  await expect(page).toHaveURL(/\/isi-warna/);
  await open(page, `/solusi?rubik=${stateAfter(3, [])}`);
  await expect(
    page.getByRole("heading", { name: "Rubik ini sudah selesai" }),
  ).toBeVisible();
});

test("every sticker on the board has the same size", async ({ page }) => {
  // The center holds a name and a lock, which once made its row taller.
  const measure = () =>
    page.locator(".around > .face").evaluate((face) => {
      const boxes = [...face.children].map((el) => el.getBoundingClientRect());
      const widths = boxes.map((b) => b.width);
      const heights = boxes.map((b) => b.height);
      const all = [...widths, ...heights];
      return {
        count: boxes.length,
        difference: Math.max(...all) - Math.min(...all),
        clipped: [...face.children].filter(
          (el) =>
            el.scrollWidth > el.clientWidth ||
            el.scrollHeight > el.clientHeight,
        ).length,
      };
    });
  for (const width of [1440, 1201, 1100, 820, 390, 330]) {
    await page.setViewportSize({ width, height: 900 });
    for (const size of SIZES) {
      await open(page, `/isi-warna?ukuran=${size}&baru=1`);
      for (const filled of [false, true]) {
        if (filled) {
          await button(page, "Isi dengan rubik acak").click();
          await expect(page.getByText("6 dari 6 sisi selesai")).toBeVisible();
        }
        const board = await measure();
        const label = `${size}x${size}, ${width}px, ${filled ? "filled" : "empty"}`;
        expect(board.count, label).toBe(size * size);
        expect(board.difference, label).toBeLessThan(0.6);
        expect(board.clipped, label).toBe(0);
      }
    }
  }
});

test("the camera keeps each side by itself and says how to turn", async ({
  page,
}) => {
  const state = stateAfter(3, scramble(3));
  // Stands in for a camera: a canvas that shows one side of a real cube.
  await page.addInitScript(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    const context = canvas.getContext("2d")!;
    let colors: string[] = [];
    const draw = () => {
      context.fillStyle = "#777";
      context.fillRect(0, 0, 1280, 720);
      const cell = 180;
      colors.forEach((color, i) => {
        context.fillStyle = "#111";
        const x = 640 + ((i % 3) - 1.5) * cell;
        const y = 360 + (Math.floor(i / 3) - 1.5) * cell;
        context.fillRect(x, y, cell, cell);
        context.fillStyle = color;
        context.fillRect(x + 8, y + 8, cell - 16, cell - 16);
      });
    };
    setInterval(draw, 50);
    Object.assign(window, {
      showSide: (next: string[]) => {
        colors = next;
        draw();
      },
    });
    navigator.mediaDevices.getUserMedia = async () => canvas.captureStream(20);
  });
  /** What the camera sees when the cube is held like this, by a warm lamp. */
  const show = (pose: Pose | null) =>
    page.evaluate(
      (next) =>
        (window as unknown as { showSide(c: string[]): void }).showSide(next),
      pose
        ? placesOn(pose.front, pose.up).map((place) => {
            const { hex } = COLORS[side(state, pose.front)[place] as Face];
            const [r, g, b] = [1, 3, 5].map((i) =>
              parseInt(hex.slice(i, i + 2), 16),
            );
            return `rgb(${r * 0.92} ${g * 0.88} ${b * 0.78})`;
          })
        : [],
    );
  const kept = (face: Face) => page.locator(`.scan-net [data-side="${face}"]`);
  const said: string[] = [];
  const heading = async (name: string) => {
    said.push(name);
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  };
  // Everything the page tells the visitor to do, in order.
  await page.addInitScript(() => {
    const told: string[] = [];
    Object.assign(window, { told });
    const note = () => {
      const now = document.querySelector(".workbench h2")?.textContent;
      if (now && now !== told.at(-1)) told.push(now);
    };
    new MutationObserver(note).observe(document, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });

  await open(page, "/scan");
  await button(page, "Nyalakan kamera").click();
  await heading(text.scan.begin);
  await expect(page.locator(".scan-net button:enabled")).toHaveCount(0);

  let pose: Pose = { front: "F", up: "U" };
  const missing = new Set<Face>(FACES);
  await show(pose);
  for (;;) {
    missing.delete(pose.front);
    const turn = nextTurn(pose, [...missing]);
    if (!turn) break;
    // Nobody presses anything: holding still is enough.
    await expect(kept(pose.front)).toBeEnabled();
    // The picture is a mirror, so left and right trade places in it.
    const mirrored = { left: "right", right: "left", up: "up", down: "down" };
    await heading(text.scan.turn[mirrored[turn] as Turn]);
    if (pose.front === "R") {
      await button(page, "Cermin").click();
      await heading(text.scan.turn[turn]);
      await button(page, "Cermin").click();
      await heading(text.scan.turn[mirrored[turn] as Turn]);
    }
    if (pose.front === "B") {
      // A side can be scanned again.
      await show(null);
      await kept("B").click();
      await expect(kept("B")).toBeDisabled();
      await heading(`Sisi ${text.side.B}, pusat ${text.color.B}`);
      await show(pose);
      await expect(kept("B")).toBeEnabled();
      await heading(text.scan.turn[mirrored[turn] as Turn]);
    }
    pose = turnPose(pose, turn);
    await show(pose);
  }
  await heading(text.scan.complete);
  // One instruction per side, and no flicker in between.
  expect(
    await page.evaluate(() => (window as unknown as { told: string[] }).told),
  ).toEqual(said.filter((name, i) => name !== said[i - 1]));

  await expect(page).toHaveURL(/\/isi-warna/);
  await expect(page.getByText("Warna ini datang dari kamera")).toBeVisible();
  await button(page, "Selesaikan").click();
  await expect(page).toHaveURL(`/solusi?rubik=${state}&cara=kamera`, SOLVING);
  await playToEnd(page);
});

test("without a camera there is always the manual way", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("no", "NotAllowedError");
    };
  });
  await open(page, "/scan");
  await button(page, "Nyalakan kamera").click();
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toContainText("Kamera tidak bisa dibuka");
  await alert.getByRole("link", { name: "Isi warna manual" }).click();
  await expect(page).toHaveURL(/\/isi-warna/);
});
