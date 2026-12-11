import type { ActionType, ComplaintStatus, Priority, ReferralType } from '@prisma/client';
import { assertCaseAccess } from '../../middlewares/authorize';
import type { AuthenticatedUser } from '../../types/express';
import { BadRequestError, ConflictError, NotFoundError } from '../../utils/appError';
import { auditService } from '../audit/audit.service';
import { casesRepository, type ListCasesFilter } from './cases.repository';

export const casesService = {
  async listCases(filter: ListCasesFilter) {
    return casesRepository.findAuthorizedCases(filter);
  },

  async getCaseDetail(complaintId: string, user: AuthenticatedUser) {
    await assertCaseAccess(complaintId, user);
    const includePii = user.permissions.includes('case:view_person_pii');
    const detail = await casesRepository.findDetailById(complaintId, includePii);

    if (!detail) {
      throw new NotFoundError('Expediente no encontrado');
    }

    await auditService.logResourceEvent({
      institutionId: user.institutionId,
      actorType: 'USER',
      actorUserId: user.userId,
      action: 'CASE_VIEWED',
      resourceType: 'COMPLAINT',
      resourceId: complaintId,
      outcome: 'SUCCESS',
    });

    return detail;
  },

  async updateClassification(params: {
    complaintId: string;
    user: AuthenticatedUser;
    categoryId?: string;
    priority?: Priority;
  }) {
    await assertCaseAccess(params.complaintId, params.user);
    const current = await casesRepository.findComplaintSummary(params.complaintId);
    if (!current) {
      throw new NotFoundError('Expediente no encontrado');
    }

    const updated = await casesRepository.updateClassification({
      complaintId: params.complaintId,
      actorUserId: params.user.userId,
      categoryId: params.categoryId,
      priority: params.priority,
      previousCategoryId: current.categoryId,
      previousPriority: current.priority,
    });

    await auditService.logResourceEvent({
      institutionId: params.user.institutionId,
      actorType: 'USER',
      actorUserId: params.user.userId,
      action: 'CASE_CLASSIFIED',
      resourceType: 'COMPLAINT',
      resourceId: params.complaintId,
      outcome: 'SUCCESS',
    });

    return updated;
  },

  async changeStatus(params: {
    complaintId: string;
    user: AuthenticatedUser;
    toStatus: ComplaintStatus;
    reason: string;
  }) {
    await assertCaseAccess(params.complaintId, params.user);
    const current = await casesRepository.findComplaintSummary(params.complaintId);
    if (!current) {
      throw new NotFoundError('Expediente no encontrado');
    }

    if (current.status === params.toStatus) {
      throw new BadRequestError('El expediente ya se encuentra en el estado indicado');
    }

    const updated = await casesRepository.updateStatus({
      complaintId: params.complaintId,
      actorUserId: params.user.userId,
      fromStatus: current.status,
      toStatus: params.toStatus,
      reason: params.reason.trim(),
    });

    await auditService.logResourceEvent({
      institutionId: params.user.institutionId,
      actorType: 'USER',
      actorUserId: params.user.userId,
      action: 'CASE_STATUS_CHANGED',
      resourceType: 'COMPLAINT',
      resourceId: params.complaintId,
      outcome: 'SUCCESS',
    });

    return updated;
  },

  async assignResponsible(params: {
    complaintId: string;
    user: AuthenticatedUser;
    targetUserId: string;
  }) {
    await assertCaseAccess(params.complaintId, params.user);
    const current = await casesRepository.findComplaintSummary(params.complaintId);
    if (!current) {
      throw new NotFoundError('Expediente no encontrado');
    }

    const target = await casesRepository.findTargetUserInInstitution(
      params.targetUserId,
      params.user.institutionId,
    );
    if (!target) {
      throw new NotFoundError('Usuario responsable no encontrado o inactivo');
    }

    const hasConflict = await casesRepository.hasRecusal(params.complaintId, params.targetUserId);
    if (hasConflict) {
      throw new ConflictError(
        'El usuario seleccionado tiene una recusación por conflicto de intereses en este expediente',
      );
    }

    const assignment = await casesRepository.assignUser({
      complaintId: params.complaintId,
      targetUserId: target.id,
      targetUserName: target.fullName,
      assignedById: params.user.userId,
      currentStatus: current.status,
    });

    await auditService.logResourceEvent({
      institutionId: params.user.institutionId,
      actorType: 'USER',
      actorUserId: params.user.userId,
      action: 'CASE_ASSIGNED',
      resourceType: 'COMPLAINT',
      resourceId: params.complaintId,
      outcome: 'SUCCESS',
    });

    return assignment;
  },

  async recuseAndEscalate(params: {
    complaintId: string;
    user: AuthenticatedUser;
    excludedUserId?: string;
    escalatedToId?: string;
    reason: string;
  }) {
    await assertCaseAccess(params.complaintId, params.user);
    const current = await casesRepository.findComplaintSummary(params.complaintId);
    if (!current) {
      throw new NotFoundError('Expediente no encontrado');
    }

    const targetExcludedId = params.excludedUserId ?? params.user.userId;
    const alreadyRecused = await casesRepository.hasRecusal(params.complaintId, targetExcludedId);
    if (alreadyRecused) {
      throw new ConflictError('La recusación para este usuario ya fue registrada');
    }

    if (params.escalatedToId) {
      if (params.escalatedToId === targetExcludedId) {
        throw new BadRequestError('No se puede escalar el caso al mismo usuario recusado');
      }
      const escalatedTarget = await casesRepository.findTargetUserInInstitution(
        params.escalatedToId,
        params.user.institutionId,
      );
      if (!escalatedTarget) {
        throw new NotFoundError('Usuario destino del escalamiento no encontrado');
      }
      const escalatedHasConflict = await casesRepository.hasRecusal(
        params.complaintId,
        params.escalatedToId,
      );
      if (escalatedHasConflict) {
        throw new ConflictError('El usuario destino del escalamiento también está recusado');
      }
    }

    const recusal = await casesRepository.registerRecusalAndEscalate({
      complaintId: params.complaintId,
      excludedUserId: targetExcludedId,
      reportedById: params.user.userId,
      escalatedToId: params.escalatedToId ?? null,
      reason: params.reason.trim(),
      currentStatus: current.status,
    });

    await auditService.logResourceEvent({
      institutionId: params.user.institutionId,
      actorType: 'USER',
      actorUserId: params.user.userId,
      action: 'CASE_RECUSAL_CREATED',
      resourceType: 'COMPLAINT',
      resourceId: params.complaintId,
      outcome: 'SUCCESS',
    });

    return recusal;
  },

  async addAction(params: {
    complaintId: string;
    user: AuthenticatedUser;
    actionType: ActionType;
    details: string;
  }) {
    await assertCaseAccess(params.complaintId, params.user);
    return casesRepository.createAction({
      complaintId: params.complaintId,
      actorUserId: params.user.userId,
      actionType: params.actionType,
      details: params.details.trim(),
    });
  },

  async addReferral(params: {
    complaintId: string;
    user: AuthenticatedUser;
    referralType: ReferralType;
    destination: string;
    reason: string;
  }) {
    await assertCaseAccess(params.complaintId, params.user);
    const referral = await casesRepository.createReferral({
      complaintId: params.complaintId,
      createdById: params.user.userId,
      referralType: params.referralType,
      destination: params.destination.trim(),
      reason: params.reason.trim(),
    });

    await auditService.logResourceEvent({
      institutionId: params.user.institutionId,
      actorType: 'USER',
      actorUserId: params.user.userId,
      action: 'CASE_REFERRED',
      resourceType: 'COMPLAINT',
      resourceId: params.complaintId,
      outcome: 'SUCCESS',
    });

    return referral;
  },

  async sendMessage(params: {
    complaintId: string;
    user: AuthenticatedUser;
    content: string;
  }) {
    await assertCaseAccess(params.complaintId, params.user);
    const message = await casesRepository.createStaffMessage(
      params.complaintId,
      params.user.userId,
      params.content.trim(),
    );

    await auditService.logResourceEvent({
      institutionId: params.user.institutionId,
      actorType: 'USER',
      actorUserId: params.user.userId,
      action: 'CASE_STAFF_MESSAGE_SENT',
      resourceType: 'COMPLAINT',
      resourceId: params.complaintId,
      outcome: 'SUCCESS',
    });

    return message;
  },
};
