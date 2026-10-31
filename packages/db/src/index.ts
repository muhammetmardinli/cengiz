import { loadDatabaseUrls, type DatabaseRole, type DatabaseTarget } from "@cengiz/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export function createDatabaseClient(target: DatabaseTarget, role: DatabaseRole = "application") {
  const connectionString = loadDatabaseUrls().get(target, role);
  const pool = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
  });
  const db = drizzle({ client: pool, schema });
  return { db, pool, close: () => pool.end() };
}

export * from "./schema";
