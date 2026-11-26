import assert from "node:assert/strict";
import { test } from "node:test";
import { addressInput, consentSubject, guestInput } from "../src/contracts";
test("guest email does not imply verification and address phone is delivery-only", () => {
  assert.deepEqual(guestInput.parse({ name: "Misafir", email: "GUEST@EXAMPLE.COM" }), { name: "Misafir", email: "guest@example.com" });
  assert.equal(addressInput.safeParse({ label: "Ev", recipient: "Test User", phone: "05000000000", province: "İstanbul", district: "Kadıköy", line1: "Açık adres 12" }).success, true);
  assert.equal(consentSubject("abc"), "customer:abc");
});
