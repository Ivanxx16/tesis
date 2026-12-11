import { IncidentFrequency, InvolvedRole } from '@prisma/client';
import { prisma } from '../../config/prisma';

export const publicReportsRepository = {
  async findDefaultInstitution() {
    return prisma.institution.findFirst({
      where: { code: 'INST-DEFAULT', isActive: true },
      select: { id: true, retentionDays: true },
    });
  },

  async findActiveCategory(categoryId: string, institutionId: string) {
    return prisma.complaintCategory.findFirst({
      where: { id: categoryId, institutionId, isActive: true },
      select: { id: true, name: true },
    });
  },

  async createComplaintWithCredential(data: {
    institutionId: string;
    categoryId: string;
    description: string;
    approximateDate?: string | null;
    incidentLocation?: string | null;
    frequency: IncidentFrequency;
    trackingCode: string;
    secretHash: string;
    persons: Array<{
      roleInIncident: InvolvedRole;
      contextNote?: string | null;
      fullName?: string | null;
      institutionalRef?: string | null;
    }>;
  }) {
    return prisma.$transaction(async (tx) => {
      const complaint = await tx.complaint.create({
        data: {
          institutionId: data.institutionId,
          categoryId: data.categoryId,
          description: data.description,
          approximateDate: data.approximateDate ?? null,
          incidentLocation: data.incidentLocation ?? null,
          frequency: data.frequency,
          status: 'RECEIVED',
          priority: 'MEDIUM',
        },
        select: {
          id: true,
          institutionId: true,
          status: true,
          createdAt: true,
        },
      });

      await tx.trackingCredential.create({
        data: {
          complaintId: complaint.id,
          trackingCode: data.trackingCode,
          secretHash: data.secretHash,
        },
      });

      await tx.caseStatusHistory.create({
        data: {
          complaintId: complaint.id,
          fromStatus: null,
          toStatus: 'RECEIVED',
          reason: 'Registro inicial anónimo recibido en la plataforma',
        },
      });

      for (const person of data.persons) {
        const createdPerson = await tx.complaintPerson.create({
          data: {
            complaintId: complaint.id,
            roleInIncident: person.roleInIncident,
            contextNote: person.contextNote ?? null,
          },
        });

        if (person.fullName || person.institutionalRef) {
          await tx.complaintPersonIdentity.create({
            data: {
              complaintPersonId: createdPerson.id,
              fullName: person.fullName ?? null,
              institutionalRef: person.institutionalRef ?? null,
            },
          });
        }
      }

      return complaint;
    });
  },
};
