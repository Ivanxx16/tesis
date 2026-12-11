import { ActionType, ComplaintStatus, Prisma, Priority, ReferralType } from '@prisma/client';
import { prisma } from '../../config/prisma';
import type { AuthenticatedUser } from '../../types/express';

export interface ListCasesFilter {
  user: AuthenticatedUser;
  status?: ComplaintStatus;
  priority?: Priority;
  categoryId?: string;
  limit: number;
  offset: number;
}

export const casesRepository = {
  async findAuthorizedCases(filter: ListCasesFilter) {
    const orVisibility: Prisma.ComplaintWhereInput[] = [
      {
        assignments: {
          some: { userId: filter.user.userId, isActive: true },
        },
      },
    ];

    if (filter.user.permissions.includes('case:triage')) {
      orVisibility.push({ status: 'RECEIVED' });
    }
    if (filter.user.permissions.includes('case:supervise_escalated')) {
      orVisibility.push({ status: 'ESCALATED' });
    }

    const where: Prisma.ComplaintWhereInput = {
      institutionId: filter.user.institutionId,
      recusals: {
        none: { excludedUserId: filter.user.userId },
      },
      OR: orVisibility,
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.priority ? { priority: filter.priority } : {}),
      ...(filter.categoryId ? { categoryId: filter.categoryId } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.complaint.findMany({
        where,
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
        take: filter.limit,
        skip: filter.offset,
        select: {
          id: true,
          status: true,
          priority: true,
          createdAt: true,
          updatedAt: true,
          category: { select: { id: true, name: true } },
          trackingCredential: { select: { trackingCode: true } },
          assignments: {
            where: { isActive: true },
            select: {
              user: { select: { id: true, fullName: true } },
            },
          },
        },
      }),
      prisma.complaint.count({ where }),
    ]);

    return { items, total };
  },

  async findDetailById(complaintId: string, includePersonPii: boolean) {
    return prisma.complaint.findUnique({
      where: { id: complaintId },
      include: {
        category: { select: { id: true, name: true } },
        trackingCredential: { select: { trackingCode: true } },
        persons: {
          select: {
            id: true,
            roleInIncident: true,
            contextNote: true,
            ...(includePersonPii
              ? {
                  identity: {
                    select: { fullName: true, institutionalRef: true },
                  },
                }
              : {}),
          },
        },
        evidences: {
          where: { purgedAt: null },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            originalFilename: true,
            mimeType: true,
            sizeBytes: true,
            sha256Hash: true,
            uploadedByReporter: true,
            createdAt: true,
          },
        },
        assignments: {
          where: { isActive: true },
          include: {
            user: {
              select: { id: true, fullName: true, role: { select: { code: true, name: true } } },
            },
          },
        },
        actions: {
          orderBy: { createdAt: 'desc' },
          include: {
            actorUser: { select: { id: true, fullName: true } },
          },
        },
        statusHistory: {
          orderBy: { createdAt: 'asc' },
          include: {
            changedBy: { select: { id: true, fullName: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            senderType: true,
            content: true,
            createdAt: true,
            senderUser: { select: { id: true, fullName: true } },
          },
        },
        referrals: {
          orderBy: { referredAt: 'desc' },
          include: {
            createdBy: { select: { id: true, fullName: true } },
          },
        },
        recusals: {
          orderBy: { createdAt: 'desc' },
          include: {
            excludedUser: { select: { id: true, fullName: true } },
            reportedBy: { select: { id: true, fullName: true } },
            escalatedTo: { select: { id: true, fullName: true } },
          },
        },
      },
    });
  },

  async findComplaintSummary(complaintId: string) {
    return prisma.complaint.findUnique({
      where: { id: complaintId },
      select: { id: true, institutionId: true, status: true, priority: true, categoryId: true },
    });
  },

  async updateClassification(params: {
    complaintId: string;
    actorUserId: string;
    categoryId?: string;
    priority?: Priority;
    previousCategoryId: string;
    previousPriority: Priority;
  }) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.complaint.update({
        where: { id: params.complaintId },
        data: {
          ...(params.categoryId ? { categoryId: params.categoryId } : {}),
          ...(params.priority ? { priority: params.priority } : {}),
        },
      });

      if (params.categoryId && params.categoryId !== params.previousCategoryId) {
        await tx.caseAction.create({
          data: {
            complaintId: params.complaintId,
            actorUserId: params.actorUserId,
            actionType: 'CLASSIFICATION',
            previousValue: params.previousCategoryId,
            newValue: params.categoryId,
            details: 'Reclasificación de categoría del expediente',
          },
        });
      }

      if (params.priority && params.priority !== params.previousPriority) {
        await tx.caseAction.create({
          data: {
            complaintId: params.complaintId,
            actorUserId: params.actorUserId,
            actionType: 'PRIORITY_CHANGE',
            previousValue: params.previousPriority,
            newValue: params.priority,
            details: `Cambio de prioridad a ${params.priority}`,
          },
        });
      }

      return updated;
    });
  },

  async updateStatus(params: {
    complaintId: string;
    actorUserId: string;
    fromStatus: ComplaintStatus;
    toStatus: ComplaintStatus;
    reason: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const now = new Date();
      const updated = await tx.complaint.update({
        where: { id: params.complaintId },
        data: {
          status: params.toStatus,
          ...(params.toStatus === 'CLOSED' ? { closedAt: now } : {}),
          ...(params.toStatus === 'ARCHIVED' ? { archivedAt: now } : {}),
        },
      });

      await tx.caseStatusHistory.create({
        data: {
          complaintId: params.complaintId,
          fromStatus: params.fromStatus,
          toStatus: params.toStatus,
          changedById: params.actorUserId,
          reason: params.reason,
        },
      });

      return updated;
    });
  },

  async hasRecusal(complaintId: string, userId: string) {
    const recusal = await prisma.caseRecusal.findFirst({
      where: { complaintId, excludedUserId: userId },
      select: { id: true },
    });
    return Boolean(recusal);
  },

  async findTargetUserInInstitution(userId: string, institutionId: string) {
    return prisma.user.findFirst({
      where: { id: userId, institutionId, isActive: true },
      select: { id: true, fullName: true },
    });
  },

  async assignUser(params: {
    complaintId: string;
    targetUserId: string;
    targetUserName: string;
    assignedById: string;
    currentStatus: ComplaintStatus;
  }) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.assignment.findFirst({
        where: { complaintId: params.complaintId, userId: params.targetUserId, isActive: true },
      });
      if (existing) {
        return existing;
      }

      const assignment = await tx.assignment.create({
        data: {
          complaintId: params.complaintId,
          userId: params.targetUserId,
          assignedById: params.assignedById,
          isActive: true,
        },
      });

      await tx.caseAction.create({
        data: {
          complaintId: params.complaintId,
          actorUserId: params.assignedById,
          actionType: 'ASSIGNMENT',
          newValue: params.targetUserName,
          details: `Asignación de expediente a ${params.targetUserName}`,
        },
      });

      if (params.currentStatus === 'RECEIVED' || params.currentStatus === 'IN_REVIEW') {
        await tx.complaint.update({
          where: { id: params.complaintId },
          data: { status: 'ASSIGNED' },
        });
        await tx.caseStatusHistory.create({
          data: {
            complaintId: params.complaintId,
            fromStatus: params.currentStatus,
            toStatus: 'ASSIGNED',
            changedById: params.assignedById,
            reason: `Expediente asignado a ${params.targetUserName}`,
          },
        });
      }

      return assignment;
    });
  },

  async registerRecusalAndEscalate(params: {
    complaintId: string;
    excludedUserId: string;
    reportedById: string;
    escalatedToId?: string | null;
    reason: string;
    currentStatus: ComplaintStatus;
  }) {
    return prisma.$transaction(async (tx) => {
      const recusal = await tx.caseRecusal.create({
        data: {
          complaintId: params.complaintId,
          excludedUserId: params.excludedUserId,
          reportedById: params.reportedById,
          escalatedToId: params.escalatedToId ?? null,
          reason: params.reason,
        },
      });

      await tx.assignment.updateMany({
        where: {
          complaintId: params.complaintId,
          userId: params.excludedUserId,
          isActive: true,
        },
        data: {
          isActive: false,
          unassignedAt: new Date(),
        },
      });

      if (params.escalatedToId) {
        await tx.assignment.create({
          data: {
            complaintId: params.complaintId,
            userId: params.escalatedToId,
            assignedById: params.reportedById,
            isActive: true,
          },
        });
      }

      await tx.complaint.update({
        where: { id: params.complaintId },
        data: { status: 'ESCALATED' },
      });

      await tx.caseStatusHistory.create({
        data: {
          complaintId: params.complaintId,
          fromStatus: params.currentStatus,
          toStatus: 'ESCALATED',
          changedById: params.reportedById,
          reason: `Escalamiento por recusación / conflicto de intereses: ${params.reason}`,
        },
      });

      await tx.caseAction.create({
        data: {
          complaintId: params.complaintId,
          actorUserId: params.reportedById,
          actionType: 'UNASSIGNMENT',
          details: `Recusación registrada y caso escalado. Motivo: ${params.reason}`,
        },
      });

      return recusal;
    });
  },

  async createAction(params: {
    complaintId: string;
    actorUserId: string;
    actionType: ActionType;
    details: string;
  }) {
    return prisma.caseAction.create({
      data: {
        complaintId: params.complaintId,
        actorUserId: params.actorUserId,
        actionType: params.actionType,
        details: params.details,
      },
      include: { actorUser: { select: { id: true, fullName: true } } },
    });
  },

  async createReferral(params: {
    complaintId: string;
    createdById: string;
    referralType: ReferralType;
    destination: string;
    reason: string;
  }) {
    return prisma.caseReferral.create({
      data: params,
      include: { createdBy: { select: { id: true, fullName: true } } },
    });
  },

  async createStaffMessage(complaintId: string, staffUserId: string, content: string) {
    return prisma.caseMessage.create({
      data: {
        complaintId,
        senderType: 'STAFF',
        senderUserId: staffUserId,
        content,
      },
      select: {
        id: true,
        senderType: true,
        content: true,
        createdAt: true,
        senderUser: { select: { id: true, fullName: true } },
      },
    });
  },
};
