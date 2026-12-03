// Offline test of both webhooks with fake, correctly signed payloads.
// Network calls (Resend, Paddle API) are mocked. Run: node scripts/test-webhooks.mjs
import { createHmac, generateKeyPairSync } from 'node:crypto';
import assert from 'node:assert/strict';

const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const PUB = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64');
Object.assign(process.env, {
  LICENSE_PRIVATE_KEY: privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'),
  RAZORPAY_WEBHOOK_SECRET: 'rzp_test_secret',
  PADDLE_WEBHOOK_SECRET: 'pdl_test_secret',
  PADDLE_API_KEY: 'pdl_key',
  PADDLE_PRICE_ID: 'pri_pro',
  PADDLE_ENV: 'sandbox',
  RESEND_API_KEY: 're_test',
});

const sent = [];
globalThis.fetch = async (url, init = {}) => {
  if (String(url).startsWith('https://api.resend.com')) {
    sent.push(JSON.parse(init.body));
    return new Response('{"id":"email_1"}', { status: 200 });
  }
  if (String(url).includes('/customers/ctm_1')) {
    return new Response(JSON.stringify({ data: { email: 'buyer@example.com' } }), { status: 200 });
  }
  return new Response('not found', { status: 404 });
};

const { POST: razorpay } = await import('../api/razorpay-webhook.js');
const { POST: paddle } = await import('../api/paddle-webhook.js');
const { verifyLicense } = await import('../api/_lib/license.js');

const req = (body, headers) => new Request('https://x/api', { method: 'POST', body, headers });
const keyFrom = (email) => email.text.match(/LIC-[A-Za-z0-9_.-]+/)[0];

// --- Razorpay ---
const rzpBody = JSON.stringify({
  event: 'payment.captured',
  payload: { payment: { entity: { id: 'pay_ABC', amount: 4900, currency: 'INR', email: 'Kriti@Example.com', created_at: 1796237000 } } },
});
const rzpSig = createHmac('sha256', 'rzp_test_secret').update(rzpBody).digest('hex');

let res = await razorpay(req(rzpBody, { 'x-razorpay-signature': rzpSig }));
assert.equal(res.status, 200);
assert.equal(sent.length, 1);
assert.deepEqual(sent[0].to, ['Kriti@Example.com']);
const rzpLicense = verifyLicense(keyFrom(sent[0]), PUB);
assert.equal(rzpLicense.e, 'kriti@example.com');
assert.equal(rzpLicense.s, 'razorpay');
console.log('✓ razorpay: valid payment → licence emailed and verifies');

res = await razorpay(req(rzpBody, { 'x-razorpay-signature': 'deadbeef' }));
assert.equal(res.status, 401);
console.log('✓ razorpay: forged signature rejected');

const cheap = rzpBody.replace('"amount":4900', '"amount":100');
res = await razorpay(req(cheap, { 'x-razorpay-signature': createHmac('sha256', 'rzp_test_secret').update(cheap).digest('hex') }));
assert.equal(res.status, 200);
assert.equal(sent.length, 1);
console.log('✓ razorpay: wrong amount ignored (no key sent)');

// --- Paddle ---
const pdlBody = JSON.stringify({
  event_type: 'transaction.completed',
  data: { id: 'txn_1', customer_id: 'ctm_1', billed_at: '2026-12-03T05:00:00Z', items: [{ price: { id: 'pri_pro' } }] },
});
const ts = Math.floor(Date.now() / 1000);
const h1 = createHmac('sha256', 'pdl_test_secret').update(`${ts}:${pdlBody}`).digest('hex');

res = await paddle(req(pdlBody, { 'paddle-signature': `ts=${ts};h1=${h1}` }));
assert.equal(res.status, 200);
assert.equal(sent.length, 2);
const pdlLicense = verifyLicense(keyFrom(sent[1]), PUB);
assert.equal(pdlLicense.e, 'buyer@example.com');
assert.equal(pdlLicense.s, 'paddle');
console.log('✓ paddle: valid payment → customer email looked up, licence emailed and verifies');

res = await paddle(req(pdlBody, { 'paddle-signature': `ts=${ts};h1=${'0'.repeat(64)}` }));
assert.equal(res.status, 401);
console.log('✓ paddle: forged signature rejected');

const old = ts - 3600;
const oldH1 = createHmac('sha256', 'pdl_test_secret').update(`${old}:${pdlBody}`).digest('hex');
res = await paddle(req(pdlBody, { 'paddle-signature': `ts=${old};h1=${oldH1}` }));
assert.equal(res.status, 401);
console.log('✓ paddle: replayed (hour-old) notification rejected');

const other = pdlBody.replace('pri_pro', 'pri_other');
const otherH1 = createHmac('sha256', 'pdl_test_secret').update(`${ts}:${other}`).digest('hex');
res = await paddle(req(other, { 'paddle-signature': `ts=${ts};h1=${otherH1}` }));
assert.equal(res.status, 200);
assert.equal(sent.length, 2);
console.log('✓ paddle: other products ignored');

// --- Geo ---
const { GET: geo } = await import('../api/geo.js');
const g = await (await geo(new Request('https://x/api/geo', { headers: { 'x-vercel-ip-country': 'IN' } }))).json();
assert.equal(g.country, 'IN');
console.log('✓ geo: returns visitor country');

console.log('\nAll webhook tests passed.');
