import path from 'node:path';

export const ALLOWED_EVIDENCE_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const EXTENSION_BY_MIME: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export function detectMimeFromMagicBytes(buffer: Buffer): string | null {
  if (buffer.length < 12) {
    return null;
  }

  // PDF: %PDF-
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return 'application/pdf';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export function extensionForMime(mimeType: string): string {
  return EXTENSION_BY_MIME[mimeType] ?? '.bin';
}

export function sanitizeFilename(originalName: string): string {
  const base = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, '_');
  return base.slice(0, 180) || 'evidencia';
}

const EICAR_SIGNATURE = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';

export interface MalwareScanResult {
  clean: boolean;
  reason?: string;
}

/**
 * Interfaz de análisis antimalware previo al almacenamiento.
 * Verifica firmas de prueba (EICAR) y cabeceras de ejecutables/scripts embebidos;
 * preparada para conectarse a un demonio externo (ej. ClamAV) mediante socket/stream.
 */
export async function scanBufferForMalware(buffer: Buffer): Promise<MalwareScanResult> {
  if (buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a) {
    return { clean: false, reason: 'Ejecutable PE/MZ rechazado' };
  }

  const headAscii = buffer.subarray(0, Math.min(buffer.length, 4096)).toString('latin1');
  if (headAscii.includes(EICAR_SIGNATURE)) {
    return { clean: false, reason: 'Firma de malware detectada (EICAR)' };
  }

  const lowerHead = headAscii.toLowerCase();
  if (lowerHead.includes('<?php') || lowerHead.includes('<script')) {
    return { clean: false, reason: 'Contenido potencialmente activo o script rechazado' };
  }

  return { clean: true };
}
