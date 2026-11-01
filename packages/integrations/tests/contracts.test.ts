import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, mkdir, readdir, readFile, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { projectRoot } from "@cengiz/config";
import { encryptPayload, decryptPayload, payloadSignature, createSafeLogger, localMailbox, mailboxSummary, localFileStorage, unconfiguredPayment, unconfiguredShipping } from "../src/index";

test("encrypted payload authenticates store/context and rejects tampering", () => {
  const key = randomBytes(32).toString("hex"); const value = { token: "private", recipient: "sample@example.invalid" };
  const envelope = encryptPayload(key, "store:request", value);
  assert.deepEqual(decryptPayload(key, "store:request", envelope), value);
  assert.ok(!JSON.stringify(envelope).includes(value.token));
  assert.throws(() => decryptPayload(key, "other:request", envelope), /INVALID_PAYLOAD/);
  assert.throws(() => decryptPayload(key, "store:request", { ...envelope, tag: randomBytes(16).toString("base64") }), /INVALID_PAYLOAD/);
  assert.equal(payloadSignature(key, { a: 1, b: 2 }), payloadSignature(key, { b: 2, a: 1 }));
});

test("logs discard secrets, arbitrary errors and untrusted fields", () => {
  const lines: string[] = []; const id = randomUUID();
  createSafeLogger((line) => lines.push(line))("job.started", { eventId: id, attempt: 1, email: "private@example.invalid", url: "secret", errorCode: "PRIVATE_TOKEN", stack: "private", correlationId: "secret" });
  const log = JSON.parse(lines[0]);
  assert.equal(log.eventId, id); assert.equal(log.attempt, 1);
  for (const field of ["email", "url", "errorCode", "stack", "correlationId"]) assert.equal(log[field], undefined);
  assert.ok(!lines[0].includes("private"));
});

test("local mailbox and storage preserve immutable effects and access boundaries", async () => {
  const parent = resolve(projectRoot(), "local-data/integration-tests"); await mkdir(parent, { recursive: true });
  const directory = await mkdtemp(join(parent, "contracts-"));
  try {
    const mailbox = localMailbox(join(directory, "mail"));
    const context = { eventId: randomUUID(), storeId: randomUUID(), correlationId: randomUUID(), createdAt: new Date().toISOString() };
    const message = { kind: "probe" as const, to: "sample@example.invalid", name: "<script>", url: "http://127.0.0.1:3000/#private" };
    const receipts = await Promise.all(Array.from({ length: 20 }, () => mailbox.deliver(message, context)));
    assert.equal(new Set(receipts.map((entry) => entry.receipt)).size, 1);
    assert.equal((await readdir(join(directory, "mail"))).length, 2);
    await assert.rejects(mailbox.deliver({ ...message, name: "different" }, context), /FILE_CONFLICT/);
    const html = await readFile(join(directory, "mail", `${context.eventId}.html`), "utf8");
    assert.ok(html.includes("&lt;script&gt;")); assert.ok(!html.includes("<script>"));
    assert.equal((await mailboxSummary(join(directory, "mail")))[0].recipient, "s***@example.invalid");
    const storage = localFileStorage(join(directory, "files"));
    const bytes = Buffer.from("%PDF-1.7 synthetic");
    const input = { storeId: context.storeId, version: 1, visibility: "private" as const, contentType: "application/pdf" as const, bytes };
    const ref = await storage.put(input);
    assert.deepEqual(await storage.read(ref, { storeId: context.storeId, allowPrivate: true }), bytes);
    await assert.rejects(storage.read(ref, { storeId: randomUUID(), allowPrivate: true }), /STORAGE_FORBIDDEN/);
    await assert.rejects(storage.read(ref, { storeId: context.storeId, allowPrivate: false }), /STORAGE_FORBIDDEN/);
    await assert.rejects(storage.put({ ...input, visibility: "public" }), /STORAGE_FORBIDDEN/);
    await assert.rejects(storage.put({ ...input, bytes: Buffer.from("bad") }), /INVALID_PAYLOAD/);
    await assert.rejects(storage.put({ ...input, bytes: Buffer.alloc(10_000_001) }), /FILE_TOO_LARGE/);
    await assert.rejects(storage.put({ ...input, objectId: "../escape" }));
    await assert.rejects(storage.put({ ...input, objectId: ref.objectId, bytes: Buffer.from("%PDF- changed") }), /FILE_CONFLICT/);
    const next = await storage.put({ ...input, objectId: ref.objectId, version: 2, bytes: Buffer.from("%PDF- version2") });
    assert.equal(next.version, 2);
    const png = await storage.put({ ...input, visibility: "public", contentType: "image/png", bytes: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]) });
    assert.equal((await storage.read(png, { storeId: context.storeId, allowPrivate: false })).length, 9);
  } finally {
    assert.equal(dirname(resolve(directory)), parent);
    await rm(directory, { recursive: true, force: true });
  }
});

test("unconfigured financial and shipping providers cannot report success", async () => {
  assert.equal(unconfiguredPayment.configured, false); assert.equal(unconfiguredShipping.configured, false);
  await assert.rejects(unconfiguredPayment.query("reference"), /NOT_CONFIGURED/);
  await assert.rejects(unconfiguredShipping.track("reference"), /NOT_CONFIGURED/);
});
