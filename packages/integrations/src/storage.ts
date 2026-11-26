import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, realpath } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { writeImmutable } from "./atomic-file";
import { IntegrationError } from "./contracts";

export const maxUploadBytes = 10_000_000;
export const fileReferenceSchema = z.object({
  storeId: z.uuid(), objectId: z.uuid(), version: z.number().int().min(1).max(1_000_000),
  visibility: z.enum(["public", "private"]), contentType: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf", "text/csv"]),
  bytes: z.number().int().min(1).max(maxUploadBytes), checksum: z.string().regex(/^[a-f0-9]{64}$/),
}).strict();
const refSchema = fileReferenceSchema;
export type FileReference = z.infer<typeof refSchema>;
export interface FileStorage {
  readonly id: string;
  put(input: { storeId: string; objectId?: string; version: number; visibility: "public" | "private"; contentType: FileReference["contentType"]; bytes: Buffer }): Promise<FileReference>;
  read(reference: FileReference, access: { storeId: string; allowPrivate: boolean }): Promise<Buffer>;
}
function headerMatches(bytes: Buffer, type: string) {
  if (type === "text/csv") { try { return !bytes.includes(0) && new TextDecoder("utf-8", { fatal: true }).decode(bytes).includes(";"); } catch { return false; } }
  if (type === "application/pdf") return bytes.subarray(0, 5).toString() === "%PDF-";
  if (type === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (type === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP";
}
export function localFileStorage(directory: string): FileStorage {
  async function objectPath(ref: FileReference) {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    let parent = await realpath(directory);
    for (const segment of [ref.visibility, ref.storeId, ref.objectId]) {
      parent = join(parent, segment);
      await mkdir(parent, { mode: 0o700 }).catch((error: NodeJS.ErrnoException) => { if (error.code !== "EEXIST") throw error; });
      const info = await lstat(parent);
      if (!info.isDirectory() || info.isSymbolicLink()) throw new IntegrationError("STORAGE_FORBIDDEN");
    }
    return join(parent, `v${ref.version}.bin`);
  }
  return {
    id: "local-files",
    async put(input) {
      if (!input.bytes.length || input.bytes.length > maxUploadBytes) throw new IntegrationError("FILE_TOO_LARGE");
      if (input.visibility === "public" && ["application/pdf", "text/csv"].includes(input.contentType)) throw new IntegrationError("STORAGE_FORBIDDEN");
      if (!headerMatches(input.bytes, input.contentType)) throw new IntegrationError("INVALID_PAYLOAD");
      const ref = refSchema.parse({ ...input, objectId: input.objectId ?? randomUUID(), bytes: input.bytes.length, checksum: createHash("sha256").update(input.bytes).digest("hex") });
      const path = await objectPath(ref);
      await writeImmutable(path, input.bytes);
      await writeImmutable(`${path}.json`, Buffer.from(JSON.stringify(ref)));
      return ref;
    },
    async read(input, access) {
      const ref = refSchema.parse(input);
      if (ref.storeId !== access.storeId || (ref.visibility === "private" && !access.allowPrivate)) throw new IntegrationError("STORAGE_FORBIDDEN");
      const path = await objectPath(ref);
      const info = await lstat(path);
      if (!info.isFile() || info.isSymbolicLink()) throw new IntegrationError("STORAGE_FORBIDDEN");
      const bytes = await readFile(path);
      if (bytes.length !== ref.bytes || createHash("sha256").update(bytes).digest("hex") !== ref.checksum) throw new IntegrationError("FILE_CONFLICT");
      return bytes;
    },
  };
}
