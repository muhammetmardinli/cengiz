import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { join } from "node:path";

export type AuthMessage = { kind: "invitation" | "password-reset"; to: string; url: string; name: string };
export type AuthMailSender = (message: AuthMessage) => Promise<void>;

export function localMailCapture(directory: string): AuthMailSender {
  return async (message) => {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await writeFile(join(directory, `${Date.now()}-${randomUUID()}.json`), JSON.stringify(message, null, 2), { flag: "wx", mode: 0o600 });
  };
}
