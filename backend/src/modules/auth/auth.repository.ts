import { prisma } from '../../config/prisma';

export const authRepository = {
  async findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });
  },

  async createSession(data: { id: string; userId: string; expiresAt: Date }) {
    return prisma.session.create({ data });
  },

  async revokeSession(sessionId: string) {
    return prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async revokeAllUserSessionsExcept(userId: string, keepSessionId?: string) {
    return prisma.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(keepSessionId ? { id: { not: keepSessionId } } : {}),
      },
      data: { revokedAt: new Date() },
    });
  },

  async updateUserPassword(userId: string, passwordHash: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  },

  async findUserById(userId: string) {
    return prisma.user.findUnique({ where: { id: userId } });
  },
};
