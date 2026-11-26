import assert from "node:assert/strict";
import { test } from "node:test";
import { pagePolicy } from "../src/lib/page-security";
test("IP-30 production CSP uses a nonce and restricts providers and active content", () => {
  const policy = pagePolicy("test-nonce");
  assert.match(policy, /script-src 'self' 'nonce-test-nonce' 'strict-dynamic';/);
  assert.doesNotMatch(policy, /unsafe-eval|upgrade-insecure-requests/);
  assert.match(policy, /frame-src 'self' https:\/\/www.paytr.com https:\/\/\*\.paytr.com;/);
  assert.match(policy, /object-src 'none'/); assert.match(policy, /base-uri 'self'/);
  assert.match(pagePolicy("n", { https: true }), /upgrade-insecure-requests/);
  assert.match(pagePolicy("n", { development: true }), /unsafe-eval/);
});
