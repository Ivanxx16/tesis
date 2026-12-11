import { IncidentFrequency, InvolvedRole } from '@prisma/client';
import { BadRequestError, NotFoundError } from '../../utils/appError';
import {
  generatePrivateCredential,
  generateTrackingCode,
  hashSecret,
} from '../../utils/crypto';
import { auditService } from '../audit/audit.service';
import { evidencesService, type UploadedFileInput } from '../evidences/evidences.service';
import { publicReportsRepository } from './publicReports.repository';

export interface SubmitPublicReportInput {
  categoryId: string;
  description: string;
  approximateDate?: string;
  incidentLocation?: string;
  frequency?: IncidentFrequency;
  persons?: Array<{
    roleInIncident: InvolvedRole;
    contextNote?: string;
    fullName?: string;
    institutionalRef?: string;
  }>;
  files?: UploadedFileInput[];
}

export const publicReportsService = {
  async submitReport(input: SubmitPublicReportInput) {
    const institution = await publicReportsRepository.findDefaultInstitution();
    if (!institution) {
      throw new NotFoundError('Institución no disponible para recepción de denuncias');
    }

    const category = await publicReportsRepository.findActiveCategory(
      input.categoryId,
      institution.id,
    );
    if (!category) {
      throw new BadRequestError('Categoría de denuncia inválida o inactiva');
    }

    const trackingCode = generateTrackingCode();
    const privateCredential = generatePrivateCredential();
    const secretHash = await hashSecret(privateCredential);

    const complaint = await publicReportsRepository.createComplaintWithCredential({
      institutionId: institution.id,
      categoryId: category.id,
      description: input.description.trim(),
      approximateDate: input.approximateDate?.trim() || null,
      incidentLocation: input.incidentLocation?.trim() || null,
      frequency: input.frequency ?? 'UNKNOWN',
      trackingCode,
      secretHash,
      persons: (input.persons ?? []).map((p) => ({
        roleInIncident: p.roleInIncident,
        contextNote: p.contextNote?.trim() || null,
        fullName: p.fullName?.trim() || null,
        institutionalRef: p.institutionalRef?.trim() || null,
      })),
    });

    const uploadedEvidences = [];
    for (const file of input.files ?? []) {
      const saved = await evidencesService.validateAndStoreFile({
        complaintId: complaint.id,
        file,
        uploadedByReporter: true,
        institutionId: institution.id,
      });
      uploadedEvidences.push(saved);
    }

    await auditService.logResourceEvent({
      institutionId: institution.id,
      actorType: 'REPORTER',
      action: 'REPORT_SUBMITTED',
      resourceType: 'COMPLAINT',
      resourceId: complaint.id,
      outcome: 'SUCCESS',
    });

    return {
      trackingCode,
      privateCredential,
      status: complaint.status,
      createdAt: complaint.createdAt,
      evidencesCount: uploadedEvidences.length,
    };
  },
};
