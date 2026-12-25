import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { Pool } from "pg";
import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const origin = `http://localhost:${process.env.TEST_PORT || 3101}`;
export const headers = { Origin: origin };
export const password = "Kata-sandi-uji-123!";

/** Opens a page and waits until its buttons work, however slow the machine is. */
export async function open(page: Page, address: string) {
  await page.goto(address);
  await untilReady(page);
}
export async function reload(page: Page) {
  await page.reload();
  await untilReady(page);
}
const untilReady = (page: Page) =>
  // React marks an element once it listens to it.
  page.waitForFunction(() => {
    const buttons = [...document.querySelectorAll("button")];
    return (
      buttons.length > 0 &&
      buttons.every((button) =>
        Object.keys(button).some((key) => key.startsWith("__reactProps")),
      )
    );
  });

/** Waits as long as the auth server asks after too many rapid attempts. */
async function waitForLimit(headers: Record<string, string>) {
  const seconds = Number(headers["x-retry-after"] || 10);
  expect(seconds).toBeLessThanOrEqual(10);
  await delay((seconds + 0.1) * 1000);
}

/** Posts to the auth server, which limits rapid attempts: waits once if asked. */
export async function postAuth(
  client: APIRequestContext,
  url: string,
  options: { headers: Record<string, string>; data: object },
) {
  const response = await client.post(url, options);
  if (response.status() !== 429) return response;
  await waitForLimit(response.headers());
  return client.post(url, options);
}

/**
 * The same for the form on the page. All tests share one address, so how many
 * attempts are left depends on how fast the tests before this one were.
 */
export async function submitAuth(page: Page, name: "Masuk" | "Buat akun") {
  const press = async () => {
    const answer = page.waitForResponse((response) =>
      /\/api\/auth\/sign-(in|up)\/email$/.test(response.url()),
    );
    await page.getByRole("main").getByRole("button", { name }).click();
    return answer;
  };
  const response = await press();
  if (response.status() !== 429) return;
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Terlalu banyak percobaan",
  );
  await waitForLimit(response.headers());
  expect((await press()).status()).not.toBe(429);
}

/** Creates an account in this browser context and returns its email. */
export async function signUp(client: APIRequestContext, name: string) {
  const data = { name, email: `uji-${randomUUID()}@example.com`, password };
  const response = await postAuth(client, "/api/auth/sign-up/email", {
    headers,
    data,
  });
  expect(response.status()).toBe(200);
  return data.email;
}

/** Roles are granted out of band, the way npm run role:set does it. */
export async function setRole(email: string, role: string | null) {
  const pool = new Pool({
    connectionString: process.env.STARTER_TEST_DATABASE_URL,
    max: 1,
  });
  try {
    const { rowCount } = await pool.query(
      'UPDATE "user" SET role = $1 WHERE email = $2',
      [role, email],
    );
    expect(rowCount).toBe(1);
  } finally {
    await pool.end();
  }
}
