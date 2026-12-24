import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { availablePostgresPort, root } from "./lib.mjs";
import {
  dockerAvailable,
  startPortable,
  stopPortable,
} from "./portable-postgres.mjs";

const mode = process.argv[2];
if (!["unit", "e2e"].includes(mode))
  throw new Error("Use npm test or npm run test:e2e.");
const project = `starter-pg-test-${randomBytes(8).toString("hex")}`;
const password = randomBytes(24).toString("hex");
const dockerArgs = ["compose", "-p", project, "-f", "compose.test.yaml"];
// Without Docker the same PostgreSQL version runs from .data/, in a folder that
// belongs to this run only.
const useDocker = dockerAvailable();
const portableDir = resolve(root, ".data", project);
const env = { ...process.env, STARTER_TEST_PASSWORD: password };
let active;
let interrupted = false;
function interrupt() {
  interrupted = true;
  active?.kill("SIGTERM");
}
process.once("SIGINT", interrupt);
process.once("SIGTERM", interrupt);

async function run(command, args, childEnv = env, capture = false) {
  if (interrupted) throw new Error("Tests interrupted.");
  return new Promise((accept, reject) => {
    let output = "";
    active = spawn(command, args, {
      cwd: root,
      env: childEnv,
      stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit",
    });
    if (capture)
      active.stdout.on("data", (chunk) => {
        output += chunk;
      });
    active.once("error", reject);
    active.once("close", (code) => {
      active = undefined;
      if (code === 0 && !interrupted) accept(output);
      else
        reject(
          new Error(`${command} exited with status ${code ?? "interrupted"}.`),
        );
    });
  });
}

async function startDocker() {
  await run("docker", [
    ...dockerArgs,
    "up",
    "-d",
    "--wait",
    "--wait-timeout",
    "60",
    "postgres",
  ]);
  const address = await run(
    "docker",
    [...dockerArgs, "port", "postgres", "5432"],
    env,
    true,
  );
  const port = address.trim().match(/^127\.0\.0\.1:(\d+)$/)?.[1];
  if (!port)
    throw new Error("Could not determine the isolated PostgreSQL port.");
  return port;
}

async function startWithoutDocker() {
  const port = await availablePostgresPort();
  await startPortable({
    dataDir: portableDir,
    user: "starter_test",
    password,
    database: "starter_test",
    port,
  });
  return port;
}

/** Removes only what this run created. */
function cleanUp() {
  if (useDocker) {
    const result = spawnSync(
      "docker",
      [...dockerArgs, "down", "--volumes", "--remove-orphans"],
      { cwd: root, env, stdio: "inherit" },
    );
    if (result.error || result.status !== 0)
      throw new Error(
        `Remove the disposable Docker Compose project ${project} after checking Docker.`,
      );
    return;
  }
  if (!stopPortable(portableDir))
    throw new Error(`Stop the test server and remove ${portableDir}.`);
  for (const path of [
    portableDir,
    `${portableDir}.log`,
    `${portableDir}-setup.log`,
  ])
    rmSync(path, { recursive: true, force: true, maxRetries: 5 });
}

try {
  console.log(
    "Starting an isolated PostgreSQL test server. The app database is not used.",
  );
  const port = await (useDocker ? startDocker() : startWithoutDocker());
  const url = `postgresql://starter_test:${password}@127.0.0.1:${port}/starter_test`;
  const testEnv = {
    ...env,
    DATABASE_URL: url,
    MIGRATION_DATABASE_URL: url,
    STARTER_TEST_DATABASE_URL: url,
    STARTER_TEST_RUN: project,
    BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
    BETTER_AUTH_URL: `http://localhost:${process.env.TEST_PORT || 3101}`,
  };
  delete testEnv.__NEXT_PROCESSED_ENV;
  await run(process.execPath, ["scripts/migrate.mjs"], testEnv);
  await run(process.execPath, ["scripts/seed.mjs"], testEnv);
  if (mode === "unit") {
    const files = readdirSync(resolve(root, "tests"))
      .filter((file) => file.endsWith(".test.mjs"))
      .map((file) => `tests/${file}`);
    await run(process.execPath, ["--test", ...files], testEnv);
  } else {
    await run(
      process.execPath,
      [
        resolve(root, "node_modules/@playwright/test/cli.js"),
        "test",
        // npm run test:e2e -- e2e/api.spec.ts runs only that file.
        ...process.argv.slice(3),
      ],
      testEnv,
    );
  }
} catch (error) {
  console.error(
    `Tests stopped: ${error.message}${useDocker ? " Start Docker Desktop if needed." : ""}`,
  );
  process.exitCode = interrupted ? 130 : 1;
} finally {
  try {
    cleanUp();
  } catch (error) {
    console.error(`Test cleanup failed. ${error.message}`);
    process.exitCode = 1;
  }
}
