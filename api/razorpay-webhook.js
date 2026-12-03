// POST /api/razorpay-webhook
// Razorpay Dashboard › Settings › Webhooks: URL = https://<your-site>/api/razorpay-webhook,
// event "payment.captured", secret = RAZORPAY_WEBHOOK_SECRET.
import { createHmac } from 'node:crypto';
import { issueLicense } from './_lib/license.js';
import { sendLicenseEmail } from './_lib/email.js';
import { json, safeEqualHex, isEmail } from './_lib/http.js';

export async function POST(request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return json(500, { error: 'not configured' });

  // Signature is computed over the exact raw body, so read it as text first.
  const raw = await request.text();
  const expected = createHmac('sha256', secret).update(raw).digest('hex');
  if (!safeEqualHex(expected, request.headers.get('x-razorpay-signature') || '')) {
    return json(401, { error: 'bad signature' });
  }

  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return json(400, { error: 'bad json' });
  }
  // Acknowledge events we don't use so Razorpay doesn't retry them.
  if (event.event !== 'payment.captured') return json(200, { ignored: event.event });

  const payment = event.payload?.payment?.entity ?? {};
  const minAmount = Number(process.env.RAZORPAY_MIN_AMOUNT_PAISE || 4900); // ₹49
  if (payment.currency !== 'INR' || Number(payment.amount) < minAmount) {
    return json(200, { ignored: 'amount/currency does not match letitcook Pro' });
  }
  if (!isEmail(payment.email)) {
    // Make "Email" a required field on your Razorpay Payment Page.
    console.error('razorpay: payment without email', payment.id);
    return json(200, { ignored: 'no email' });
  }

  const license = issueLicense({
    email: payment.email,
    orderId: payment.id,
    source: 'razorpay',
    issuedAt: payment.created_at || Date.now() / 1000,
  });

  try {
    await sendLicenseEmail({ to: payment.email, license, orderId: payment.id });
  } catch (err) {
    console.error('razorpay: email failed', payment.id, err);
    return json(500, { error: 'email failed' }); // non-2xx makes Razorpay retry
  }
  console.log('razorpay: licence sent', payment.id);
  return json(200, { ok: true });
}
