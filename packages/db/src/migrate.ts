import { loadDatabaseUrls, type DatabaseTarget } from "@cengiz/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { fileURLToPath } from "node:url";

const target: DatabaseTarget = process.argv.includes("--test") ? "test" : "development";
const connectionString = loadDatabaseUrls().get(target, "migration");
const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 5_000 });

try {
  await migrate(drizzle({ client: pool }), {
    migrationsFolder: fileURLToPath(new URL("../drizzle/", import.meta.url)),
  });
  console.log(`${target} veritabanı migration tamamlandı.`);
} finally {
  await pool.end();
}
