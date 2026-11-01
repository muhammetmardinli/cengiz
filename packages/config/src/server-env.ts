import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parse } from "dotenv";

export function projectRoot() {
  let candidate = resolve(process.cwd());
  for (;;) {
    const manifest = join(candidate, "package.json");
    if (existsSync(manifest) && JSON.parse(readFileSync(manifest, "utf8")).name === "cengiz-commerce") return candidate;
    const parent = dirname(candidate);
    if (parent === candidate) throw new Error("Proje kökü bulunamadı");
    candidate = parent;
  }
}

export function serverEnvironment() {
  const path = process.env.CENGIZ_ENV_FILE ?? join(projectRoot(), ".env.local");
  return { ...(existsSync(path) ? parse(readFileSync(path, "utf8")) : {}), ...process.env };
}
