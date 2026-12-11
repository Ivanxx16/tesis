import type { AuditActorType, AuditOutcome, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';

export interface CreateAuditLogInput {
  institutionId?: string | null;
  actorType: AuditActorType;
  actorUserId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  outcome: AuditOutcome;
  metadata?: Prisma.InputJsonValue;
}

export interface AuditFilter {
  institutionId: string;
  action?: string;
  outcome?: AuditOutcome;
  resourceType?: string;
  limit: number;
  offset: number;
}

export const auditRepository = {
  async create(input: CreateAuditLogInput) {
    return prisma.auditLog.create({
      data: {
        institutionId: input.institutionId ?? null,
        actorType: input.actorType,
        actorUserId: input.actorUserId ?? null,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId ?? null,
        outcome: input.outcome,
        metadata: input.metadata,
      },
    });
  },

  async findMany(filter: AuditFilter) {
    const where: Prisma.AuditLogWhereInput = {
      institutionId: filter.institutionId,
      ...(filter.action ? { action: filter.action } : {}),
      ...(filter.outcome ? { outcome: filter.outcome } : {}),
      ...(filter.resourceType ? { resourceType: filter.resourceType } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: filter.limit,
        skip: filter.offset,
        select: {
          id: true,
          actorType: true,
          actorUserId: true,
          action: true,
          resourceType: true,
          resourceId: true,
          outcome: true,
          metadata: true,
          createdAt: true,
          actorUser: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return { items, total };
  },
};
