import type { Request, Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../../config/env';
import { asyncHandler } from '../../utils/asyncHandler';
import { publicReportsService } from './publicReports.service';

export const uploadPublicEvidences = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_EVIDENCE_SIZE_BYTES,
    files: 5,
  },
});

const personSchema = z
  .object({
    roleInIncident: z
      .enum(['STUDENT', 'TEACHER', 'STAFF', 'EXTERNAL', 'UNKNOWN'])
      .default('UNKNOWN'),
    contextNote: z.string().trim().max(255).optional(),
    fullName: z.string().trim().max(180).optional(),
    institutionalRef: z.string().trim().max(120).optional(),
  })
  .strict();

export const submitPublicReportSchema = z
  .object({
    categoryId: z.string().uuid('Categoría inválida'),
    description: z
      .string()
      .trim()
      .min(20, 'La descripción debe tener al menos 20 caracteres')
      .max(5000),
    approximateDate: z.string().trim().max(120).optional(),
    incidentLocation: z.string().trim().max(200).optional(),
    frequency: z.enum(['SINGLE', 'OCCASIONAL', 'RECURRENT', 'UNKNOWN']).optional(),
    persons: z.union([z.array(personSchema).max(10), z.string()]).optional(),
  })
  .strict();

function parsePersonsField(
  raw: z.infer<typeof submitPublicReportSchema>['persons'],
): z.infer<typeof personSchema>[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  const parsedJson = JSON.parse(raw) as unknown;
  return z.array(personSchema).max(10).parse(parsedJson);
}

export const publicReportsController = {
  submit: asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof submitPublicReportSchema>;
    const persons = parsePersonsField(body.persons);
    const files = Array.isArray(req.files) ? req.files : [];

    const result = await publicReportsService.submitReport({
      categoryId: body.categoryId,
      description: body.description,
      approximateDate: body.approximateDate,
      incidentLocation: body.incidentLocation,
      frequency: body.frequency,
      persons,
      files: files.map((f) => ({
        originalname: f.originalname,
        buffer: f.buffer,
        size: f.size,
      })),
    });

    res.status(201).json({
      ok: true,
      data: result,
    });
  }),
};
