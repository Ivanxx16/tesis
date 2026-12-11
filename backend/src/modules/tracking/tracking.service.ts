import { BadRequestError, TooManyRequestsError, UnauthorizedError } from '../../utils/appError';
import { verifySecret } from '../../utils/crypto';
import { auditService } from '../audit/audit.service';
import { trackingRepository } from './tracking.repository';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

async function verifyTrackingAccess(trackingCode: string, privateCredential: string) {
  const normalizedCode = trackingCode.trim().toUpperCase();
  const record = await trackingRepository.findByTrackingCode(normalizedCode);

  if (!record) {
    throw new UnauthorizedError('Código de denuncia o credencial privada inválidos');
  }

  if (record.lockedUntil && record.lockedUntil.getTime() > Date.now()) {
    throw new TooManyRequestsError(
      'Acceso temporalmente bloqueado por múltiples intentos fallidos. Intenta más tarde.',
    );
  }

  const valid = await verifySecret(record.secretHash, privateCredential.trim());
  if (!valid) {
    const nextAttempts = record.failedAttempts + 1;
    const lockedUntil =
      nextAttempts >= MAX_FAILED_ATTEMPTS
        ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000)
        : null;

    await trackingRepository.registerFailedAttempt(record.id, nextAttempts, lockedUntil);

    await auditService.logResourceEvent({
      institutionId: record.complaint.institutionId,
      actorType: 'REPORTER',
      action: 'TRACKING_AUTH_FAILED',
      resourceType: 'COMPLAINT',
      resourceId: record.complaintId,
      outcome: 'DENIED',
    });

    throw new UnauthorizedError('Código de denuncia o credencial privada inválidos');
  }

  await trackingRepository.resetFailedAttempts(record.id);
  return record;
}

export const trackingService = {
  async getStatus(trackingCode: string, privateCredential: string) {
    const record = await verifyTrackingAccess(trackingCode, privateCredential);

    await auditService.logResourceEvent({
      institutionId: record.complaint.institutionId,
      actorType: 'REPORTER',
      action: 'TRACKING_STATUS_VIEWED',
      resourceType: 'COMPLAINT',
      resourceId: record.complaintId,
      outcome: 'SUCCESS',
    });

    return {
      trackingCode: record.trackingCode,
      category: record.complaint.category.name,
      status: record.complaint.status,
      createdAt: record.complaint.createdAt,
      updatedAt: record.complaint.updatedAt,
      statusHistory: record.complaint.statusHistory,
      messages: record.complaint.messages,
    };
  },

  async sendMessage(trackingCode: string, privateCredential: string, content: string) {
    const record = await verifyTrackingAccess(trackingCode, privateCredential);

    if (record.complaint.status === 'CLOSED' || record.complaint.status === 'ARCHIVED') {
      throw new BadRequestError('No es posible enviar mensajes en un caso cerrado o archivado');
    }

    const message = await trackingRepository.createReporterMessage(
      record.complaintId,
      content.trim(),
    );

    await auditService.logResourceEvent({
      institutionId: record.complaint.institutionId,
      actorType: 'REPORTER',
      action: 'TRACKING_MESSAGE_SENT',
      resourceType: 'COMPLAINT',
      resourceId: record.complaintId,
      outcome: 'SUCCESS',
    });

    return message;
  },
};
