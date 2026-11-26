import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanText, consentInput, documentInput, publicPagePath } from "../src/contracts";

test("unsafe markup is removed and unsafe links fail closed", () => {
  assert.equal(cleanText("Merhaba<script>alert(1)</script><b>dünya</b>"), "Merhabadünya");
  assert.throws(() => cleanText("javascript:alert(1)"), /UNSAFE_LINK/);
  assert.throws(() => cleanText("http://example.test"), /UNSAFE_LINK/);
  assert.equal(publicPagePath("hakkimizda"), "/sayfa/hakkimizda");
});
test("legal types and separate consent semantics are validated", () => {
  assert.ok(documentInput.safeParse({ kind: "legal", key: "distance_contract", title: "Mesafeli sözleşme", body: "Taslak" }).success);
  assert.equal(documentInput.safeParse({ kind: "legal", key: "unknown", title: "Metin", body: "Taslak" }).success, false);
  const base = { subjectRef: "subject-123", evidenceRef: "event-123", channel: "web" as const };
  assert.ok(consentInput.safeParse({ ...base, purpose: "marketing", decision: "rejected" }).success);
  assert.ok(consentInput.safeParse({ ...base, purpose: "marketing", decision: "withdrawn" }).success);
  assert.ok(consentInput.safeParse({ ...base, purpose: "disclosure", decision: "seen", documentRevisionId: "4a34de3e-9b9d-4c15-9a5e-446e35fb7e42" }).success);
  assert.equal(consentInput.safeParse({ ...base, purpose: "disclosure", decision: "accepted" }).success, false);
  assert.equal(consentInput.safeParse({ ...base, purpose: "contract", decision: "accepted" }).success, false);
});
