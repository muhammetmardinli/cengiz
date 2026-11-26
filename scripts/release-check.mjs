import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const read = path => readFileSync(resolve(root, path), 'utf8');
// Source-level blockers, not a substitute for remote deployment acceptance.
const checks = [
  ['Node 24', process.versions.node.split('.')[0] === '24'],
  ['Next.js 16.4.6', JSON.parse(read('apps/web/package.json')).dependencies.next === '16.4.6'],
  ['Production integration adapter', !read('packages/integrations/src/runtime.ts').includes('z.literal("local")')],
  ['Production staff mail', !read('packages/auth/src/runtime.ts').includes('z.literal("local-capture")')],
  ['Production customer mail', !read('packages/customers/src/runtime.ts').includes('z.literal("local-capture")')],
  ['Live payments implemented', !read('packages/checkout/src/payment.ts').includes('PAYMENT_LIVE_DISABLED')],
];
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'BLOCKED'}: ${name}`);
console.log('DNS, TLS, database restore, mail delivery and payment acceptance require separate server checks.');
if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
