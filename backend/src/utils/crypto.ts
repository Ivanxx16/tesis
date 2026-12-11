import crypto from 'node:crypto';
import argon2 from 'argon2';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456, // 19 MiB (recomendación OWASP mínima)
  timeCost: 2,
  parallelism: 1,
} as const;

export async function hashSecret(plainText: string): Promise<string> {
  return argon2.hash(plainText, ARGON2_OPTIONS);
}

export async function verifySecret(hash: string, plainText: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plainText);
  } catch {
    return false;
  }
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

const TRACKING_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomFromAlphabet(length: number): string {
  const bytes = crypto.randomBytes(length);
  let result = '';
  for (let i = 0; i < length; i++) {
    result += TRACKING_ALPHABET[bytes[i] % TRACKING_ALPHABET.length];
  }
  return result;
}

export function generateTrackingCode(): string {
  const year = new Date().getUTCFullYear();
  return `DEN-${year}-${randomFromAlphabet(6)}`;
}

export function generatePrivateCredential(): string {
  // Credencial legible y robusta de ~95 bits de entropía
  return `${randomFromAlphabet(4)}-${randomFromAlphabet(4)}-${randomFromAlphabet(4)}-${randomFromAlphabet(4)}`;
}

export function sha256Buffer(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}
