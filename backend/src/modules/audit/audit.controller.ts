import type { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditService } from './audit.service';

export const listAuditQuerySchema = z.object({
  action: z.string().trim().min(1).max(100).optional(),
  outcome: z.enum(['SUCCESS', 'DENIED', 'ERROR']).optional(),
  resourceType: z.string().trim().min(1).max(60).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

export const auditController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const query = req.query as unknown as z.infer<typeof listAuditQuerySchema>;
    const result = await auditService.listLogs({
      institutionId: req.authUser!.institutionId,
      action: query.action,
      outcome: query.outcome,
      resourceType: query.resourceType,
      limit: query.limit,
      offset: query.offset,
    });

    res.json({
      ok: true,
      data: result.items,
      pagination: {
        total: result.total,
        limit: query.limit,
        offset: query.offset,
      },
    });
  }),
};
