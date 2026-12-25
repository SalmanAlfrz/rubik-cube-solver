import { expect, test, type Page } from "@playwright/test";
import { stateAfter } from "../src/lib/cube/index.ts";
import { setRole, signUp } from "./helpers";

const main = (page: Page) => page.getByRole("main");
const dialog = (page: Page) => page.getByRole("dialog");

/** Confirms a delete and waits until the dialog is gone. */
async function confirmDelete(page: Page) {
  await page
    .locator("[role=alertdialog], [role=dialog]")
    .getByRole("button", { name: "Hapus", exact: true })
    .click();
  await expect(page.locator("[role=alertdialog], [role=dialog]")).toHaveCount(
    0,
  );
}

test("a solution is saved, opened again, and deleted", async ({ page }) => {
  await signUp(page.request, "Penyimpan");
  await page.goto(`/solusi?kubus=${stateAfter(3, ["R", "U", "F"])}`);
  await expect(
    page.getByRole("heading", { name: "Selesai dalam 3 langkah" }),
  ).toBeVisible({ timeout: 20_000 });
  await main(page).getByRole("button", { name: "Simpan ke riwayat" }).click();
  await expect(
    main(page).getByRole("button", { name: "Tersimpan di riwayat" }),
  ).toBeDisabled();
  // After the last step the button is in the closing panel, still saved.
  await expect(
    main(page)
      .getByRole("status")
      .getByRole("button", { name: "Tersimpan di riwayat" }),
  ).toBeDisabled({ timeout: 15_000 });
  await page
    .getByRole("navigation", { name: "Utama" })
    .getByRole("link", { name: "Riwayat" })
    .click();
  await expect(main(page).getByRole("row")).toHaveCount(2);
  await main(page).getByRole("link", { name: "Buka lagi" }).click();
  await expect(
    page.getByRole("heading", { name: "Selesai dalam 3 langkah" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Kembali ke riwayat" }).click();
  await main(page)
    .getByRole("button", { name: /^Hapus solusi/ })
    .click();
  await confirmDelete(page);
  await expect(main(page)).toContainText("Belum ada solusi tersimpan");
  for (const id of ["bukan-id", crypto.randomUUID()]) {
    await page.goto(`/riwayat/${id}`);
    await expect(main(page)).toContainText("tidak ditemukan");
  }
});

test("lessons remember how far someone is", async ({ page }) => {
  await signUp(page.request, "Pelajar");
  await page.goto("/belajar");
  await expect(main(page)).toContainText("0 dari 9 materi selesai");
  await main(page).getByRole("link", { name: "Mulai belajar" }).click();
  const finish = main(page).getByRole("button", { name: "Tandai selesai" });
  await expect(finish).toBeVisible();
  await page.getByRole("link", { name: "Semua materi" }).click();
  await expect(main(page)).toContainText("Sedang dipelajari");
  await main(page).getByRole("link", { name: "Lanjutkan materi 1" }).click();
  await finish.click();
  await expect(
    main(page).getByRole("button", { name: "Sudah selesai" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Semua materi" }).click();
  await expect(main(page)).toContainText("1 dari 9 materi selesai");
  await expect(
    main(page).getByRole("link", { name: "Lanjutkan materi 2" }),
  ).toBeVisible();
});

test("the timer keeps times for the history", async ({ page }) => {
  await signUp(page.request, "Pembalap");
  // The clicked link keeps the focus; space has to reach the timer anyway.
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Timer" }).click();
  await expect(
    main(page).getByRole("button", { name: "Acakan lain" }),
  ).toBeVisible();
  const clock = main(page).getByRole("timer");
  const seconds = async () => Number(await clock.innerText());
  let previous = 0;
  for (let i = 1; i <= 2; i++) {
    const saved = page.waitForResponse(
      (r) => r.url().endsWith("/api/times") && r.status() === 201,
    );
    // Repeats the press if the page was not listening yet.
    await expect(async () => {
      await page.keyboard.up("Space");
      await page.keyboard.down("Space");
      await expect(main(page)).toContainText("Lepas untuk mulai", {
        timeout: 1000,
      });
    }).toPass();
    await page.keyboard.up("Space");
    await expect(main(page)).toContainText("Tekan apa saja untuk berhenti");
    // The second try has to be slower than the first, also on a computer that
    // was still busy during the first.
    await expect.poll(seconds).toBeGreaterThan(previous);
    await page.keyboard.press("Enter");
    await saved;
    previous = await seconds();
    expect(previous).toBeGreaterThan(0);
  }
  await main(page).getByRole("link", { name: "Riwayat waktu" }).click();
  await expect(page).toHaveURL("/riwayat/waktu");
  await expect(main(page).getByRole("row")).toHaveCount(3);
  await expect(main(page)).toContainText("lebih lambat");
  await main(page).getByRole("button", { name: "Hapus percobaan 2" }).click();
  await confirmDelete(page);
  await expect(main(page).getByRole("row")).toHaveCount(2);
});

test("admins write lessons and patterns, others cannot", async ({ page }) => {
  const email = await signUp(page.request, "Pengelola");
  await page.goto("/kelola/materi");
  await expect(main(page)).toContainText("tidak ditemukan");
  await expect(page.getByRole("link", { name: "Kelola" })).toHaveCount(0);

  await setRole(email, "admin");
  await page.goto("/");
  await page.getByRole("link", { name: "Kelola" }).click();
  await main(page).getByRole("button", { name: "Tambah materi" }).click();
  await dialog(page)
    .getByRole("textbox", { name: "Judul", exact: true })
    .fill("Cara Memegang Kubus");
  await expect(dialog(page).getByLabel("Alamat halaman")).toHaveValue(
    "cara-memegang-kubus",
  );
  await dialog(page).getByLabel("Ringkasan").fill("Posisi tangan yang enak.");
  const content = dialog(page).getByLabel("Isi materi");
  await content.fill(":::peraga\njudul: Putar\ngerakan: R Q\n:::");
  await expect(dialog(page)).toContainText(/Baris \d+:/);
  await expect(
    dialog(page).getByRole("button", { name: "Simpan materi" }),
  ).toBeDisabled();
  await content.fill("## Tangan kiri\n\nPegang **pinggirnya**.");
  await dialog(page).getByRole("button", { name: "Simpan materi" }).click();
  await expect(dialog(page)).toHaveCount(0);

  // A draft: the admin can look at it, the academy does not list it.
  await main(page).getByRole("link", { name: "Cara Memegang Kubus" }).click();
  await expect(main(page)).toContainText("Draf, baru terlihat oleh admin");
  await page.getByRole("link", { name: "Semua materi" }).click();
  await expect(
    page.getByRole("heading", { name: "Belajar dari nol" }),
  ).toBeVisible();
  await expect(main(page)).not.toContainText("Cara Memegang Kubus");
  await page.goto("/kelola/materi");
  await main(page)
    .getByRole("switch", { name: "Tayangkan Cara Memegang Kubus" })
    .click();
  await expect(
    main(page).getByRole("switch", { name: "Tayangkan Cara Memegang Kubus" }),
  ).toBeChecked();
  await page.goto("/belajar");
  await expect(main(page)).toContainText("Cara Memegang Kubus");
  await page.goto("/kelola/materi");
  await main(page)
    .getByRole("button", { name: "Hapus Cara Memegang Kubus" })
    .click();
  await confirmDelete(page);
  await expect(main(page)).not.toContainText("Cara Memegang Kubus");

  await main(page).getByRole("link", { name: "Pola" }).click();
  await expect(page).toHaveURL("/kelola/pola");
  await main(page).getByRole("button", { name: "Tambah pola" }).click();
  await dialog(page).getByLabel("Nama pola").fill("Pola Baru");
  const algorithm = dialog(page).getByRole("textbox", { name: "Algoritma" });
  await algorithm.fill("R2 X");
  await expect(dialog(page)).toContainText('"X" bukan gerakan');
  await algorithm.fill("R2 L2 U2 D2");
  await dialog(page).getByLabel("Penjelasan").fill("Garis di dua sisi.");
  await dialog(page).getByRole("button", { name: "Simpan pola" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await main(page).getByRole("link", { name: "Pola Baru" }).click();
  await expect(page.getByRole("heading", { name: "Pola Baru" })).toBeVisible();
  await page.goBack();
  await main(page).getByRole("button", { name: "Hapus Pola Baru" }).click();
  await confirmDelete(page);
  await expect(main(page)).not.toContainText("Pola Baru");
});

test("the pattern library can be filtered and played", async ({ page }) => {
  await page.goto("/pola");
  const cards = main(page).locator(".gallery > li");
  const all = await cards.count();
  await main(page).getByRole("button", { name: "Gambar" }).click();
  await expect.poll(() => cards.count()).toBeLessThan(all);
  await main(page).getByRole("button", { name: "Semua", exact: true }).click();
  await expect(cards).toHaveCount(all);
  await cards.first().getByRole("link").click();
  await expect(main(page).getByRole("heading", { level: 1 })).toBeVisible();
  // It opens with the finished pattern, and shows the way there on request.
  await expect(main(page)).toContainText("Pola selesai.");
  await main(page).getByRole("button", { name: "Peragakan" }).click();
  await expect(main(page)).not.toContainText("Pola selesai.");
  await main(page)
    .getByRole("list", { name: "Semua langkah" })
    .getByRole("button")
    .last()
    .click();
  await main(page).getByRole("button", { name: "Maju satu langkah" }).click();
  await expect(main(page)).toContainText("Pola selesai.");
});
