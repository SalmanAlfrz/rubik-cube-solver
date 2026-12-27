import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

function connect() {
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 5000,
    // Vercel keeps a server awake until its connections are closed.
    idleTimeoutMillis: process.env.VERCEL ? 5000 : 30000,
  });
  pool.on("error", () => {
    console.error(
      "An idle PostgreSQL connection was lost. Check database availability.",
    );
  });
  // Vercel pauses idle servers. Connections left open would be dead afterwards.
  if (process.env.VERCEL) attachDatabasePool(pool);
  return drizzle(pool, { schema });
}

// Prevent extra connection pools during development hot reloads.
const globalDb = globalThis as unknown as {
  starterPostgresDb?: ReturnType<typeof connect>;
};
export const db = globalDb.starterPostgresDb ?? connect();
if (process.env.NODE_ENV !== "production") globalDb.starterPostgresDb = db;
