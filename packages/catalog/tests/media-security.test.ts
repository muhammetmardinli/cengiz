import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { AccessError } from "@cengiz/auth";
import { createMediaService } from "../src/media";
const origin = "http://127.0.0.1:3000";
function fixture(authorized = true) {
  let writes = 0;
  const service = createMediaService({ baseURL: origin, storeId: crypto.randomUUID(),
    staff: { requireStaff: async () => { if (!authorized) throw new AccessError("UNAUTHENTICATED", 401); return { userId: "fixture" }; }, limitOperation: async () => {} } as never,
    client: { db: { select: () => { throw Error("Database must not be reached for invalid uploads"); } } } as never,
    storage: { put: async () => { writes++; throw Error("Unexpected storage write"); } } as never,
  });
  return { service, writes: () => writes };
}
test("IP-30 media authenticates before parsing malformed multipart", async () => {
  const { service } = fixture(false);
  const response = await service.handle(new Request(origin + "/api/media", { method: "POST", body: "malformed" }));
  assert.equal(response.status, 401);
});
test("IP-30 media requires configured Origin for every mutation", async () => {
  const { service } = fixture();
  for (const method of ["POST", "PATCH", "DELETE"]) {
    const response = await service.handle(new Request(origin + "/api/media?productId=" + crypto.randomUUID(), { method, headers: { origin: "https://foreign.invalid" }, body: method === "DELETE" ? undefined : "{}" }));
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error, "ORIGIN_FORBIDDEN");
  }
});
test("IP-30 media caps declared and streamed payloads without Content-Length", async () => {
  const { service, writes } = fixture();
  for (const declared of [false, true]) {
    const headers = new Headers({ origin }); if (declared) headers.set("content-length", "10100001");
    const response = await service.handle(new Request(origin + "/api/media", { method: "POST", headers, body: declared ? "x" : new Uint8Array(10_100_001) }));
    assert.equal(response.status, 413);
  }
  const response = await service.handle(new Request(origin + "/api/media?productId=" + crypto.randomUUID(), { method: "PATCH", headers: { origin }, body: "x".repeat(8193) }));
  assert.equal(response.status, 413); assert.equal(writes(), 0);
});
test("IP-30 media rejects pathological dimensions and MIME spoofing before storage", async () => {
  const { service, writes } = fixture();
  const wide = await sharp({ create: { width: 10001, height: 1, channels: 3, background: "white" } }).png().toBuffer();
  await assert.rejects(service.upload(new Headers(), { productId: crypto.randomUUID(), file: wide, contentType: "image/png" }), /PIXELS_TOO_LARGE/);
  const small = await sharp({ create: { width: 2, height: 2, channels: 3, background: "white" } }).png().toBuffer();
  await assert.rejects(service.upload(new Headers(), { productId: crypto.randomUUID(), file: small, contentType: "image/jpeg" }), /INVALID_PAYLOAD/);
  assert.equal(writes(), 0);
});
test("IP-30 malformed image errors do not disclose decoder or database details", async () => {
  const { service } = fixture(); const form = new FormData();
  form.set("productId", crypto.randomUUID()); form.set("file", new File(["not an image"], "fake.jpg", { type: "image/jpeg" }));
  const response = await service.handle(new Request(origin + "/api/media", { method: "POST", headers: { origin }, body: form }));
  assert.equal(response.status, 400); assert.deepEqual(await response.json(), { error: "INVALID_IMAGE" });
});
