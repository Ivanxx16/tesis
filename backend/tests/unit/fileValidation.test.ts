import { describe, expect, it } from 'vitest';
import {
  detectMimeFromMagicBytes,
  sanitizeFilename,
  scanBufferForMalware,
} from '../../src/modules/evidences/fileValidation';

describe('Evidence file validation and malware scanning', () => {
  it('detects valid PDF, PNG, JPEG and WEBP magic bytes', () => {
    expect(detectMimeFromMagicBytes(Buffer.from('%PDF-1.7\n1 0 obj...'))).toBe('application/pdf');
    expect(
      detectMimeFromMagicBytes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])),
    ).toBe('image/png');
    expect(
      detectMimeFromMagicBytes(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])),
    ).toBe('image/jpeg');
    expect(
      detectMimeFromMagicBytes(Buffer.from('RIFF1234WEBP....')),
    ).toBe('image/webp');
  });

  it('rejects disguised executables and scripts', async () => {
    const fakePdfWithMz = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(detectMimeFromMagicBytes(fakePdfWithMz)).toBeNull();
    expect((await scanBufferForMalware(fakePdfWithMz)).clean).toBe(false);

    const scriptBuffer = Buffer.from('%PDF-1.4\n<script>alert(1)</script>');
    expect((await scanBufferForMalware(scriptBuffer)).clean).toBe(false);
  });

  it('sanitizes filenames against path traversal', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeFilename('captura pantalla (1).png')).toBe('captura_pantalla__1_.png');
  });
});
