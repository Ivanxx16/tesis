import crypto from 'node:crypto';
import { env } from '../../config/env';
import { assertCaseAccess } from '../../middlewares/authorize';
import type { AuthenticatedUser } from '../../types/express';
import { BadRequestError, NotFoundError } from '../../utils/appError';
import { sha256Buffer } from '../../utils/crypto';
import { auditService } from '../audit/audit.service';
import { evidencesRepository } from './evidences.repository';
import { evidenceStorage } from './evidences.storage';
import {
  ALLOWED_EVIDENCE_MIMES,
  detectMimeFromMagicBytes,
  extensionForMime,
  sanitizeFilename,
  scanBufferForMalware,
} from './fileValidation';

export interface UploadedFileInput {
  originalname: string;
  buffer: Buffer;
  size: number;
}

export const evidencesService = {
  async validateAndStoreFile(params: {
    complaintId: string;
    file: UploadedFileInput;
    uploadedByReporter: boolean;
    uploadedByUserId?: string | null;
    institutionId: string;
  }) {
    if (params.file.size <= 0 || params.file.size > env.MAX_EVIDENCE_SIZE_BYTES) {
      throw new BadRequestError('Tamaño de archivo inválido o superior al límite permitido');
    }

    const detectedMime = detectMimeFromMagicBytes(params.file.buffer);
    if (!detectedMime || !ALLOWED_EVIDENCE_MIMES.has(detectedMime)) {
      throw new BadRequestError(
        'Formato de archivo no permitido. Solo se aceptan PDF, JPEG, PNG o WEBP válidos.',
      );
    }

    const scanResult = await scanBufferForMalware(params.file.buffer);
    if (!scanResult.clean) {
      await auditService.logResourceEvent({
        institutionId: params.institutionId,
        actorType: params.uploadedByReporter ? 'REPORTER' : 'USER',
        actorUserId: params.uploadedByUserId ?? null,
        action: 'EVIDENCE_REJECTED_MALWARE',
        resourceType: 'EVIDENCE',
        resourceId: params.complaintId,
        outcome: 'DENIED',
      });
      throw new BadRequestError('El archivo no superó la verificación de seguridad');
    }

    const storageKey = `${crypto.randomUUID()}${extensionForMime(detectedMime)}`;
    const sha256Hash = sha256Buffer(params.file.buffer);
    const originalFilename = sanitizeFilename(params.file.originalname);

    await evidenceStorage.save(storageKey, params.file.buffer);

    try {
      const record = await evidencesRepository.create({
        complaintId: params.complaintId,
        storageKey,
        originalFilename,
        mimeType: detectedMime,
        sizeBytes: params.file.size,
        sha256Hash,
        uploadedByReporter: params.uploadedByReporter,
        uploadedByUserId: params.uploadedByUserId ?? null,
      });

      await auditService.logResourceEvent({
        institutionId: params.institutionId,
        actorType: params.uploadedByReporter ? 'REPORTER' : 'USER',
        actorUserId: params.uploadedByUserId ?? null,
        action: 'EVIDENCE_UPLOADED',
        resourceType: 'EVIDENCE',
        resourceId: record.id,
        outcome: 'SUCCESS',
      });

      return record;
    } catch (err) {
      await evidenceStorage.remove(storageKey);
      throw err;
    }
  },

  async downloadEvidence(evidenceId: string, user: AuthenticatedUser) {
    const evidence = await evidencesRepository.findById(evidenceId);
    if (!evidence || evidence.purgedAt) {
      throw new NotFoundError('Evidencia no encontrada');
    }

    await assertCaseAccess(evidence.complaintId, user);

    const buffer = await evidenceStorage.read(evidence.storageKey);

    await auditService.logResourceEvent({
      institutionId: user.institutionId,
      actorType: 'USER',
      actorUserId: user.userId,
      action: 'EVIDENCE_DOWNLOADED',
      resourceType: 'EVIDENCE',
      resourceId: evidence.id,
      outcome: 'SUCCESS',
    });

    return {
      buffer,
      mimeType: evidence.mimeType,
      originalFilename: evidence.originalFilename,
    };
  },
};
