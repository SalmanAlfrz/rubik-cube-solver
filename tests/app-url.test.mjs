import test from "node:test";
import assert from "node:assert/strict";
import { appUrl, vercelUrl } from "../src/lib/app-url.ts";

const local = "http://localhost:3000";

test("the dev server's address follows the port it really got", () => {
  const dev = (PORT) => ({ NODE_ENV: "development", PORT });
  assert.equal(appUrl(local, dev("3001")), "http://localhost:3001");
  assert.equal(appUrl(local, dev("3000")), local);
  assert.equal(appUrl(`${local}/`, dev(undefined)), local);
});

test("a configured address stays as it is everywhere else", () => {
  const live = { NODE_ENV: "production", PORT: "3001" };
  assert.equal(appUrl(local, live), local);
  assert.equal(appUrl("https://app.example", live), "https://app.example");
  assert.equal(
    appUrl("https://app.example", { ...live, NODE_ENV: "development" }),
    "https://app.example",
  );
});

test("on Vercel the address comes from the deployment", () => {
  const vercel = {
    VERCEL_PROJECT_PRODUCTION_URL: "rubik.example",
    VERCEL_URL: "rubik-a1b2.example",
  };
  const at = (VERCEL_ENV) => vercelUrl({ ...vercel, VERCEL_ENV });
  assert.equal(at("production"), "https://rubik.example");
  assert.equal(at("preview"), "https://rubik-a1b2.example");
  assert.equal(vercelUrl({}), undefined);
});
