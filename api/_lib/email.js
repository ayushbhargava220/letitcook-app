// Sends the licence email through Resend (https://resend.com). Free tier: 3,000 emails/month.
// Until you verify your own domain in Resend, set EMAIL_FROM to "letitcook <onboarding@resend.dev>"
// (that sender can only deliver to the email address you signed up to Resend with).

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export async function sendLicenseEmail({ to, license, orderId }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('RESEND_API_KEY is not set');
  const from = process.env.EMAIL_FROM || 'letitcook <onboarding@resend.dev>';
  const replyTo = process.env.EMAIL_REPLY_TO;

  const text = [
    'Thanks for buying letitcook Pro!',
    '',
    'Your licence key:',
    license,
    '',
    'To activate: click the letitcook icon in your menu bar › Settings… › Pro, paste the key and click Activate.',
    '',
    `Order: ${orderId}`,
    'Questions? Just reply to this email.',
  ].join('\n');

  const html = `
  <div style="font-family:-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.6;color:#111;max-width:520px">
    <p>Thanks for buying <strong>letitcook Pro</strong>!</p>
    <p>Your licence key:</p>
    <p style="font-family:ui-monospace,Menlo,monospace;font-size:13px;background:#f4f4f5;border-radius:8px;padding:12px;word-break:break-all">${escapeHtml(license)}</p>
    <p>To activate: click the letitcook icon in your menu bar › <strong>Settings…</strong> › <strong>Pro</strong>, paste the key and click <strong>Activate</strong>.</p>
    <p style="color:#666;font-size:13px">Order: ${escapeHtml(orderId)}<br>Questions? Just reply to this email.</p>
  </div>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      // Webhook retries won't send duplicate emails.
      'Idempotency-Key': `license-${orderId}`.slice(0, 256),
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: 'Your letitcook Pro licence key',
      text,
      html,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });
  if (!res.ok) {
    throw new Error(`Resend error ${res.status}: ${await res.text()}`);
  }
}
