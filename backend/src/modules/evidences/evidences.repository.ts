import { prisma } from '../../config/prisma';

export const evidencesRepository = {
  async create(data: {
    complaintId: string;
    storageKey: string;
    originalFilename: string;
    mimeType: string;
    sizeBytes: number;
    sha256Hash: string;
    uploadedByReporter: boolean;
    uploadedByUserId?: string | null;
  }) {
    return prisma.evidence.create({
      data: {
        complaintId: data.complaintId,
        storageKey: data.storageKey,
        originalFilename: data.originalFilename,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        sha256Hash: data.sha256Hash,
        uploadedByReporter: data.uploadedByReporter,
        uploadedByUserId: data.uploadedByUserId ?? null,
      },
      select: {
        id: true,
        originalFilename: true,
        mimeType: true,
        sizeBytes: true,
        sha256Hash: true,
        uploadedByReporter: true,
        createdAt: true,
      },
    });
  },

  async findById(id: string) {
    return prisma.evidence.findUnique({
      where: { id },
      include: {
        complaint: {
          select: { id: true, institutionId: true },
        },
      },
    });
  },
};
