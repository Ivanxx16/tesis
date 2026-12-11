import { describe, expect, it } from 'vitest';
import {
  generatePrivateCredential,
  generateTrackingCode,
  hashSecret,
  sha256Buffer,
  verifySecret,
} from '../../src/utils/crypto';

describe('Crypto utilities', () => {
  it('hashes and verifies secrets using Argon2id', async () => {
    const plain = 'ClaveInstitucionalSegura#2026';
    const hash = await hashSecret(plain);

    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await verifySecret(hash, plain)).toBe(true);
    expect(await verifySecret(hash, 'ClaveIncorrecta')).toBe(false);
  });

  it('generates formatted tracking codes and distinct private credentials', () => {
    const code = generateTrackingCode();
    const cred1 = generatePrivateCredential();
    const cred2 = generatePrivateCredential();

    expect(code).toMatch(/^DEN-\d{4}-[A-Z2-9]{6}$/);
    expect(cred1).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(cred1).not.toBe(cred2);
  });

  it('computes deterministic SHA-256 digest', () => {
    const digest = sha256Buffer(Buffer.from('evidencia-prueba'));
    expect(digest).toHaveLength(64);
  });
});
