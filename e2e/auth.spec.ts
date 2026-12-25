import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  open,
  origin,
  password,
  postAuth,
  reload,
  submitAuth,
} from "./helpers";

test("sign up, stay signed in, sign out, and sign in again", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const email = `uji-${randomUUID()}@example.com`;

  // The history page explains what an account is for and leads there and back.
  await open(page, "/riwayat");
  await page.getByRole("main").getByRole("link", { name: "Buat akun" }).click();
  await expect(page).toHaveURL(/\/daftar\?kembali=/);
  await page.getByLabel("Nama").fill("Ada Pemula");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill("pendek");
  await page.getByRole("button", { name: "Buat akun" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "minimal 8",
  );
  await page.getByLabel("Kata sandi").fill(password);
  await submitAuth(page, "Buat akun");
  await expect(page).toHaveURL("/riwayat");
  await reload(page);
  await expect(
    page.getByRole("heading", { name: "Riwayat", exact: true }),
  ).toBeVisible();
  expect(
    (await context.cookies()).some(
      (cookie) => cookie.name.includes("session_token") && cookie.httpOnly,
    ),
  ).toBe(true);

  await expect(page.getByRole("banner")).toContainText("Ada Pemula");
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page.getByRole("link", { name: "Masuk" }).first()).toBeVisible();

  await open(page, "/masuk?kembali=/timer");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill("kata-sandi-salah");
  await submitAuth(page, "Masuk");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "tidak cocok",
  );
  await page.getByLabel("Kata sandi").fill(password);
  await submitAuth(page, "Masuk");
  await expect(page).toHaveURL("/timer");
  expect(errors).toEqual([]);
});

test("sign-in never leads to another site", async ({ page }) => {
  await open(page, "/masuk?kembali=//untrusted.example");
  await expect(
    page.getByRole("main").getByRole("link", { name: /buat akun/i }),
  ).not.toHaveAttribute("href", /untrusted/);
});

test("the auth server rejects foreign origins and bad data", async ({
  request,
}) => {
  const foreign = await postAuth(request, "/api/auth/sign-up/email", {
    headers: { Origin: "https://untrusted.example" },
    data: { name: "Uji", email: "asing@example.com", password },
  });
  expect(foreign.status()).toBe(403);
  const invalid = await postAuth(request, "/api/auth/sign-up/email", {
    headers: { Origin: origin },
    data: { name: "Uji", email: "bukan-email", password: "x" },
  });
  expect(invalid.status()).toBeGreaterThanOrEqual(400);
  expect(invalid.status()).toBeLessThan(500);
});
