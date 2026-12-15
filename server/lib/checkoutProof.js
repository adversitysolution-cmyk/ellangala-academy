import crypto from 'node:crypto';

function checkoutSignature(kind, id, expiry, key) {
  return crypto.createHmac('sha256', key).update(JSON.stringify(['checkout-v1', kind, id, expiry])).digest('hex');
}

export function createCheckoutProof(kind, id) {
  const key = process.env.RAZORPAY_KEY_SECRET;
  if (!key) return undefined;
  const expiry = Date.now() + 60 * 60 * 1000;
  return `${expiry}.${checkoutSignature(kind, id, expiry, key)}`;
}

export function isValidCheckoutProof(kind, id, proof) {
  const key = process.env.RAZORPAY_KEY_SECRET;
  if (!key || typeof proof !== 'string') return false;
  const match = /^(\d{13})\.([a-f0-9]{64})$/.exec(proof);
  if (!match) return false;
  const expiry = Number(match[1]);
  return expiry > Date.now() && crypto.timingSafeEqual(
    Buffer.from(match[2], 'hex'),
    Buffer.from(checkoutSignature(kind, id, expiry, key), 'hex')
  );
}
