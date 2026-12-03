// POST /api/paddle-webhook
// Paddle › Developer tools › Notifications: destination https://<your-site>/api/paddle-webhook,
// event "transaction.completed". Copy its secret key to PADDLE_WEBHOOK_SECRET.
import { createHmac } from 'node:crypto';
import { issueLicense } from './_lib/license.js';
import { sendLicenseEmail } from './_lib/email.js';
import { json, safeEqualHex, isEmail } from './_lib/http.js';

const MAX_AGE_SECONDS = 5 * 60; // reject replayed notifications

function verifyPaddleSignature(raw, header, secret) {
  // Header looks like: ts=1671552777;h1=eb4d0dc8...
  const parts = Object.fromEntries(
    String(header || '')
      .split(';')
      .map((kv) => kv.split('='))
      .filter((kv) => kv.length === 2),
  );
  const ts = Number(parts.ts);
  if (!ts || !parts.h1) return false;
  if (Math.abs(Date.now() / 1000 - ts) > MAX_AGE_SECONDS) return false;
  const expected = createHmac('sha256', secret).update(`${parts.ts}:${raw}`).digest('hex');
  return safeEqualHex(expected, parts.h1);
}

async function customerEmail(customerId) {
  const base = process.env.PADDLE_ENV === 'sandbox' ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
  const res = await fetch(`${base}/customers/${encodeURIComponent(customerId)}`, {
    headers: { Authorization: `Bearer ${process.env.PADDLE_API_KEY}` },
  });
  if (!res.ok) throw new Error(`Paddle customer lookup ${res.status}`);
  const body = await res.json();
  return body?.data?.email;
}

export async function POST(request) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  if (!secret || !process.env.PADDLE_API_KEY) return json(500, { error: 'not configured' });

  const raw = await request.text();
  if (!verifyPaddleSignature(raw, request.headers.get('paddle-signature'), secret)) {
    return json(401, { error: 'bad signature' });
  }

  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return json(400, { error: 'bad json' });
  }
  if (event.event_type !== 'transaction.completed') return json(200, { ignored: event.event_type });

  const tx = event.data ?? {};
  const priceId = process.env.PADDLE_PRICE_ID;
  const boughtPro = (tx.items ?? []).some((item) => (item.price?.id ?? item.price_id) === priceId);
  if (!boughtPro) return json(200, { ignored: 'not letitcook Pro' });

  let email;
  try {
    email = await customerEmail(tx.customer_id);
  } catch (err) {
    console.error('paddle: customer lookup failed', tx.id, err);
    return json(500, { error: 'lookup failed' }); // Paddle retries
  }
  if (!isEmail(email)) return json(200, { ignored: 'no email' });

  const license = issueLicense({
    email,
    orderId: tx.id,
    source: 'paddle',
    issuedAt: Date.parse(tx.billed_at || tx.created_at || '') / 1000 || Date.now() / 1000,
  });

  try {
    await sendLicenseEmail({ to: email, license, orderId: tx.id });
  } catch (err) {
    console.error('paddle: email failed', tx.id, err);
    return json(500, { error: 'email failed' });
  }
  console.log('paddle: licence sent', tx.id);
  return json(200, { ok: true });
}
