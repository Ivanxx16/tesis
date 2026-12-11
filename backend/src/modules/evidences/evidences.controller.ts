import type { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import { evidencesService } from './evidences.service';

export const evidenceIdParamSchema = z.object({
  id: z.string().uuid('Identificador de evidencia inválido'),
});

export const evidencesController = {
  download: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof evidenceIdParamSchema>;
    const file = await evidencesService.downloadEvidence(id, req.authUser!);

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${file.originalFilename}"`,
    );
    res.send(file.buffer);
  }),
};
