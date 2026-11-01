import { randomUUID } from "node:crypto";
import { link, mkdir, open, readFile, unlink } from "node:fs/promises";
import { dirname } from "node:path";
import { IntegrationError } from "./contracts";

/** Tam dosya görünür olmadan hedef oluşturulmaz; aynı anahtar farklı içeriği ezmez. */
export async function writeImmutable(path: string, bytes: Buffer) {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    const file = await open(temporary, "wx", 0o600);
    try { await file.writeFile(bytes); await file.sync(); } finally { await file.close(); }
    try { await link(temporary, path); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (!(await readFile(path)).equals(bytes)) throw new IntegrationError("FILE_CONFLICT");
    }
  } finally { await unlink(temporary).catch(() => {}); }
}
