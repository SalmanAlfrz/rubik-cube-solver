import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { Pool } from "pg";
import { expect, type APIRequestContext } from "@playwright/test";

export const origin = `http://localhost:${process.env.TEST_PORT || 3101}`;
export const headers = { Origin: origin };
export const password = "Kata-sandi-uji-123!";

/** Posts to the auth server, which limits rapid attempts: waits once if asked. */
export async function postAuth(
  client: APIRequestContext,
  url: string,
  options: { headers: Record<string, string>; data: object },
) {
  const response = await client.post(url, options);
  if (response.status() !== 429) return response;
  const seconds = Number(response.headers()["retry-after"] || 10);
  expect(seconds).toBeLessThanOrEqual(10);
  await delay((seconds + 0.1) * 1000);
  return client.post(url, options);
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
