import test from "node:test";
import assert from "node:assert/strict";
import { appUrl } from "../src/lib/app-url.ts";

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
