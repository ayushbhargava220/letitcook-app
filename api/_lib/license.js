// Licence keys: an Ed25519-signed payload. The server signs with LICENSE_PRIVATE_KEY;
// the Mac app verifies offline with the matching public key. No database needed.
//
// Format:  LIC-<base64url(JSON payload)>.<base64url(signature)>
// Payload: {"v":1,"p":"pro","e":"buyer@email","o":"<order id>","s":"razorpay|paddle","t":<unix seconds>}
import { createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';

const b64url = (buf) => Buffer.from(buf).toString('base64url');

function privateKey() {
  const raw = process.env.LICENSE_PRIVATE_KEY;
  if (!raw) throw new Error('LICENSE_PRIVATE_KEY is not set');
  return createPrivateKey({ key: Buffer.from(raw, 'base64'), format: 'der', type: 'pkcs8' });
}

/** Deterministic: the same order always yields the same key, so webhook retries are harmless. */
export function issueLicense({ email, orderId, source, issuedAt }) {
  const payload = {
    v: 1,
    p: 'pro',
    e: String(email).trim().toLowerCase(),
    o: String(orderId),
    s: source,
    t: Math.floor(issuedAt),
  };
  const data = Buffer.from(JSON.stringify(payload), 'utf8');
  const signature = sign(null, data, privateKey());
  return `LIC-${b64url(data)}.${b64url(signature)}`;
}

/** Used by tests and support tooling. The app has its own Swift implementation. */
export function verifyLicense(license, publicKeyRawBase64) {
  const match = /^LIC-([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(license).trim());
  if (!match) return null;
  const data = Buffer.from(match[1], 'base64url');
  const signature = Buffer.from(match[2], 'base64url');
  // Wrap the 32-byte raw key in an SPKI header so Node can load it.
  const spki = Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(publicKeyRawBase64, 'base64')]);
  const key = createPublicKey({ key: spki, format: 'der', type: 'spki' });
  if (!verify(null, data, key, signature)) return null;
  return JSON.parse(data.toString('utf8'));
}
