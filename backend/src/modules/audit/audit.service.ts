import type { AuditOutcome } from '@prisma/client';
import { auditRepository, type AuditFilter, type CreateAuditLogInput } from './audit.repository';

export const auditService = {
  async log(input: CreateAuditLogInput): Promise<void> {
    try {
      await auditRepository.create(input);
    } catch {
      // No interrumpir el flujo principal si falla el registro secundario de auditoría,
      // pero sin exponer datos sensibles en consola.
    }
  },

  async listLogs(filter: AuditFilter) {
    return auditRepository.findMany(filter);
  },

  async logAuthSuccess(institutionId: string, userId: string) {
    await this.log({
      institutionId,
      actorType: 'USER',
      actorUserId: userId,
      action: 'AUTH_LOGIN_SUCCESS',
      resourceType: 'SESSION',
      outcome: 'SUCCESS',
    });
  },

  async logAuthFailure(institutionId?: string | null, userId?: string | null) {
    await this.log({
      institutionId: institutionId ?? null,
      actorType: 'USER',
      actorUserId: userId ?? null,
      action: 'AUTH_LOGIN_FAILED',
      resourceType: 'SESSION',
      outcome: 'DENIED',
    });
  },

  async logResourceEvent(params: {
    institutionId: string;
    actorType: 'USER' | 'REPORTER' | 'SYSTEM';
    actorUserId?: string | null;
    action: string;
    resourceType: string;
    resourceId?: string | null;
    outcome: AuditOutcome;
  }) {
    await this.log({
      institutionId: params.institutionId,
      actorType: params.actorType,
      actorUserId: params.actorUserId ?? null,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId ?? null,
      outcome: params.outcome,
    });
  },
};
