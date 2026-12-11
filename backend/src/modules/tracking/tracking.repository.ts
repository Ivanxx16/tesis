import { prisma } from '../../config/prisma';

export const trackingRepository = {
  async findByTrackingCode(trackingCode: string) {
    return prisma.trackingCredential.findUnique({
      where: { trackingCode },
      include: {
        complaint: {
          select: {
            id: true,
            institutionId: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            category: { select: { name: true } },
            statusHistory: {
              orderBy: { createdAt: 'asc' },
              select: {
                id: true,
                toStatus: true,
                reason: true,
                createdAt: true,
              },
            },
            messages: {
              orderBy: { createdAt: 'asc' },
              select: {
                id: true,
                senderType: true,
                content: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });
  },

  async registerFailedAttempt(id: string, nextAttempts: number, lockedUntil: Date | null) {
    return prisma.trackingCredential.update({
      where: { id },
      data: {
        failedAttempts: nextAttempts,
        lockedUntil,
      },
    });
  },

  async resetFailedAttempts(id: string) {
    return prisma.trackingCredential.update({
      where: { id },
      data: {
        failedAttempts: 0,
        lockedUntil: null,
        lastAccessedAt: new Date(),
      },
    });
  },

  async createReporterMessage(complaintId: string, content: string) {
    return prisma.caseMessage.create({
      data: {
        complaintId,
        senderType: 'REPORTER',
        senderUserId: null,
        content,
      },
      select: {
        id: true,
        senderType: true,
        content: true,
        createdAt: true,
      },
    });
  },
};
