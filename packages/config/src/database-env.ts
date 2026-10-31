import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "dotenv";
import { z } from "zod";

const localEnvPath = resolve(import.meta.dirname, "../../../.env.local");

const databaseUrl = z.string().url().refine((value) => {
  const url = new URL(value);
  return (url.protocol === "postgresql:" || url.protocol === "postgres:") && !!url.hostname && !!url.pathname.slice(1);
});

const databaseUrlsSchema = z.object({
  DATABASE_URL: databaseUrl,
  TEST_DATABASE_URL: databaseUrl,
  MIGRATION_DATABASE_URL: databaseUrl,
  TEST_MIGRATION_DATABASE_URL: databaseUrl,
});

export type DatabaseTarget = "development" | "test";
export type DatabaseRole = "application" | "migration";

export function loadDatabaseUrls() {
  const localValues = existsSync(localEnvPath)
    ? parse(readFileSync(localEnvPath, "utf8"))
    : {};
  const parsed = databaseUrlsSchema.safeParse({ ...localValues, ...process.env });
  if (!parsed.success) {
    const names = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Veritabanı ortam ayarları eksik veya geçersiz: ${names}`);
  }

  const devName = new URL(parsed.data.DATABASE_URL).pathname;
  const testName = new URL(parsed.data.TEST_DATABASE_URL).pathname;
  if (devName === testName) {
    throw new Error("Geliştirme ve test veritabanları farklı olmalı");
  }

  return {
    get(target: DatabaseTarget, role: DatabaseRole) {
      if (target === "test") {
        return role === "migration"
          ? parsed.data.TEST_MIGRATION_DATABASE_URL
          : parsed.data.TEST_DATABASE_URL;
      }
      return role === "migration"
        ? parsed.data.MIGRATION_DATABASE_URL
        : parsed.data.DATABASE_URL;
    },
  };
}
