// Run once:  node scripts/generate-keys.mjs
// Prints a new licence signing key pair.
//  - LICENSE_PRIVATE_KEY  -> Vercel environment variable (keep it secret, never commit it)
//  - public key           -> paste into the Mac app: App/LicenseManager.swift (publicKeyBase64)
import { generateKeyPairSync } from 'node:crypto';

const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const privateDer = privateKey.export({ format: 'der', type: 'pkcs8' });
const publicRaw = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32);

console.log('LICENSE_PRIVATE_KEY (Vercel env var, secret):');
console.log(privateDer.toString('base64'));
console.log('\nLICENSE_PUBLIC_KEY (Vercel env var) and publicKeyBase64 in App/LicenseManager.swift:');
console.log(publicRaw.toString('base64'));
console.log('\nBack up the private key somewhere safe (e.g. a password manager).');
console.log('If you lose it you cannot issue keys that existing app versions accept.');
