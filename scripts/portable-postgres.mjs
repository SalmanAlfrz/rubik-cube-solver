// A real PostgreSQL 17 server without Docker, for machines that do not have it.
// Binaries and data live under .data/ (ignored by Git). Docker stays the default
// whenever it is installed; see scripts/database.mjs.
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  openSync,
  closeSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { root, runNpm } from "./lib.mjs";

const VERSION = "17.12.0-beta.19";
const binariesHome = resolve(root, ".data/postgres-bin");
export const portableDataDir = resolve(root, ".data/postgres");

const platformPackage = () => {
  const system = process.platform === "win32" ? "windows" : process.platform;
  return `@embedded-postgres/${system}-${process.arch}`;
};
const binary = (name) =>
  join(
    binariesHome,
    "node_modules",
    platformPackage(),
    "native/bin",
    process.platform === "win32" ? `${name}.exe` : name,
  );

export const hasPortableDatabase = () =>
  existsSync(join(portableDataDir, "PG_VERSION"));

export function dockerAvailable() {
  const compose = spawnSync("docker", ["compose", "version"], {
    stdio: "ignore",
    timeout: 10000,
  });
  return !compose.error && compose.status === 0;
}

function installBinaries() {
  if (existsSync(binary("postgres"))) return;
  console.log(
    `Docker is not installed. Downloading portable PostgreSQL ${VERSION} into .data/ (once).`,
  );
  mkdirSync(binariesHome, { recursive: true });
  writeFileSync(
    join(binariesHome, "package.json"),
    JSON.stringify({ private: true }),
  );
  runNpm(
    [
      "install",
      "--no-audit",
      "--no-fund",
      "--save-exact",
      `${platformPackage()}@${VERSION}`,
    ],
    binariesHome,
  );
}

// pg_ctl hands its handles to the server it starts. Writing to a file instead of
// a pipe lets this process finish while the server keeps running.
function run(name, args, logFile) {
  const out = logFile ? openSync(logFile, "a") : "ignore";
  try {
    const result = spawnSync(binary(name), args, {
      stdio: ["ignore", out, out],
      windowsHide: true,
      timeout: 90000,
      env: { ...process.env, LC_ALL: "C" },
    });
    return !result.error && result.status === 0;
  } finally {
    if (logFile) closeSync(out);
  }
}

export const isRunning = (dataDir = portableDataDir) =>
  existsSync(binary("pg_ctl")) && run("pg_ctl", ["status", "-D", dataDir]);

export async function startPortable({
  dataDir = portableDataDir,
  user,
  password,
  database,
  port,
}) {
  installBinaries();
  // Windows locks a log that two programs write, so setup output has its own file.
  const setupLog = `${dataDir}-setup.log`;
  const log = `${dataDir}.log`;
  if (!existsSync(join(dataDir, "PG_VERSION"))) {
    mkdirSync(resolve(dataDir, ".."), { recursive: true });
    const secret = `${dataDir}.pw`;
    writeFileSync(secret, password, { mode: 0o600 });
    try {
      const args = ["-D", dataDir, "-U", user, `--pwfile=${secret}`];
      if (
        !run(
          "initdb",
          [...args, "-A", "scram-sha-256", "-E", "UTF8", "--locale=C"],
          setupLog,
        )
      )
        throw new Error(
          `Could not create the local database. See ${setupLog}.`,
        );
    } finally {
      rmSync(secret, { force: true });
    }
  }
  if (!isRunning(dataDir)) {
    // Loopback only, like the Docker setup.
    const options = `-p ${port} -c listen_addresses=127.0.0.1`;
    if (
      !run(
        "pg_ctl",
        ["start", "-w", "-D", dataDir, "-l", log, "-o", options],
        setupLog,
      )
    )
      throw new Error(
        `PostgreSQL did not start. Port ${port} may be in use. See ${log}.`,
      );
  }
  const { Client } = await import("pg");
  const client = new Client({
    host: "127.0.0.1",
    port: Number(port),
    user,
    password,
    database: "postgres",
  });
  await client.connect();
  try {
    const found = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [database],
    );
    if (!found.rowCount)
      await client.query(
        `CREATE DATABASE ${client.escapeIdentifier(database)}`,
      );
  } finally {
    await client.end();
  }
}

export const stopPortable = (dataDir = portableDataDir) =>
  !isRunning(dataDir) ||
  run("pg_ctl", ["stop", "-w", "-m", "fast", "-D", dataDir]);
