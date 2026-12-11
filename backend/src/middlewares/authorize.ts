import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { auditService } from '../modules/audit/audit.service';
import type { AuthenticatedUser } from '../types/express';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../utils/appError';

export function requirePermission(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.authUser;
    if (!user) {
      next(new UnauthorizedError('Sesión requerida'));
      return;
    }

    const hasAll = requiredPermissions.every((perm) => user.permissions.includes(perm));
    if (!hasAll) {
      void auditService.logResourceEvent({
        institutionId: user.institutionId,
        actorType: 'USER',
        actorUserId: user.userId,
        action: 'RBAC_PERMISSION_DENIED',
        resourceType: 'PERMISSION',
        resourceId: requiredPermissions.join(','),
        outcome: 'DENIED',
      });
      next(new ForbiddenError('No cuentas con permisos suficientes para esta operación'));
      return;
    }

    next();
  };
}

/**
 * Verifica que el usuario autenticado tenga acceso legítimo al expediente:
 * 1. Pertenece a la misma institución.
 * 2. No tiene una recusación activa sobre el caso (conflicto de intereses).
 * 3. Tiene asignación activa sobre el expediente, O bien el caso está en triaje inicial
 *    (RECEIVED) / escalado (ESCALATED) y el usuario tiene permiso de supervisión/triaje.
 */
export async function assertCaseAccess(
  complaintId: string,
  user: AuthenticatedUser,
): Promise<void> {
  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    select: { id: true, institutionId: true, status: true },
  });

  if (!complaint || complaint.institutionId !== user.institutionId) {
    throw new NotFoundError('Expediente no encontrado');
  }

  const recusal = await prisma.caseRecusal.findFirst({
    where: {
      complaintId,
      excludedUserId: user.userId,
    },
    select: { id: true },
  });

  if (recusal) {
    await auditService.logResourceEvent({
      institutionId: user.institutionId,
      actorType: 'USER',
      actorUserId: user.userId,
      action: 'CASE_ACCESS_DENIED_RECUSAL',
      resourceType: 'COMPLAINT',
      resourceId: complaintId,
      outcome: 'DENIED',
    });
    throw new ForbiddenError('Acceso restringido por recusación o conflicto de intereses');
  }

  const assignment = await prisma.assignment.findFirst({
    where: {
      complaintId,
      userId: user.userId,
      isActive: true,
    },
    select: { id: true },
  });

  if (assignment) {
    return;
  }

  const canTriageReceived =
    complaint.status === 'RECEIVED' && user.permissions.includes('case:triage');
  const canSuperviseEscalated =
    complaint.status === 'ESCALATED' && user.permissions.includes('case:supervise_escalated');

  if (canTriageReceived || canSuperviseEscalated) {
    return;
  }

  await auditService.logResourceEvent({
    institutionId: user.institutionId,
    actorType: 'USER',
    actorUserId: user.userId,
    action: 'CASE_ACCESS_DENIED_UNASSIGNED',
    resourceType: 'COMPLAINT',
    resourceId: complaintId,
    outcome: 'DENIED',
  });

  throw new ForbiddenError('No estás asignado ni autorizado para acceder a este expediente');
}
