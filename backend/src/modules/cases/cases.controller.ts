import type { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import { casesService } from './cases.service';

export const caseIdParamSchema = z.object({
  id: z.string().uuid('Identificador de expediente inválido'),
});

export const listCasesQuerySchema = z.object({
  status: z
    .enum([
      'RECEIVED',
      'IN_REVIEW',
      'ASSIGNED',
      'IN_FOLLOWUP',
      'REFERRED',
      'ESCALATED',
      'CLOSED',
      'ARCHIVED',
    ])
    .optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  categoryId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const classifyCaseSchema = z
  .object({
    categoryId: z.string().uuid().optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  })
  .strict()
  .refine((d) => d.categoryId !== undefined || d.priority !== undefined, {
    message: 'Debes indicar categoría o prioridad',
  });

export const changeStatusSchema = z
  .object({
    status: z.enum([
      'RECEIVED',
      'IN_REVIEW',
      'ASSIGNED',
      'IN_FOLLOWUP',
      'REFERRED',
      'ESCALATED',
      'CLOSED',
      'ARCHIVED',
    ]),
    reason: z.string().trim().min(5).max(1000),
  })
  .strict();

export const assignCaseSchema = z
  .object({
    userId: z.string().uuid(),
  })
  .strict();

export const recusalSchema = z
  .object({
    excludedUserId: z.string().uuid().optional(),
    escalatedToId: z.string().uuid().optional(),
    reason: z.string().trim().min(10).max(1000),
  })
  .strict();

export const addActionSchema = z
  .object({
    actionType: z
      .enum(['NOTE', 'CLASSIFICATION', 'PRIORITY_CHANGE', 'ASSIGNMENT', 'UNASSIGNMENT', 'EVIDENCE_REVIEW', 'OTHER'])
      .default('NOTE'),
    details: z.string().trim().min(5).max(3000),
  })
  .strict();

export const addReferralSchema = z
  .object({
    referralType: z.enum(['INTERNAL', 'EXTERNAL']),
    destination: z.string().trim().min(3).max(180),
    reason: z.string().trim().min(5).max(2000),
  })
  .strict();

export const sendStaffMessageSchema = z
  .object({
    content: z.string().trim().min(2).max(2000),
  })
  .strict();

export const casesController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const query = req.query as unknown as z.infer<typeof listCasesQuerySchema>;
    const result = await casesService.listCases({
      user: req.authUser!,
      status: query.status,
      priority: query.priority,
      categoryId: query.categoryId,
      limit: query.limit,
      offset: query.offset,
    });
    res.json({
      ok: true,
      data: result.items,
      pagination: { total: result.total, limit: query.limit, offset: query.offset },
    });
  }),

  detail: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof caseIdParamSchema>;
    const data = await casesService.getCaseDetail(id, req.authUser!);
    res.json({ ok: true, data });
  }),

  classify: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof caseIdParamSchema>;
    const body = req.body as z.infer<typeof classifyCaseSchema>;
    const data = await casesService.updateClassification({
      complaintId: id,
      user: req.authUser!,
      categoryId: body.categoryId,
      priority: body.priority,
    });
    res.json({ ok: true, data });
  }),

  changeStatus: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof caseIdParamSchema>;
    const body = req.body as z.infer<typeof changeStatusSchema>;
    const data = await casesService.changeStatus({
      complaintId: id,
      user: req.authUser!,
      toStatus: body.status,
      reason: body.reason,
    });
    res.json({ ok: true, data });
  }),

  assign: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof caseIdParamSchema>;
    const body = req.body as z.infer<typeof assignCaseSchema>;
    const data = await casesService.assignResponsible({
      complaintId: id,
      user: req.authUser!,
      targetUserId: body.userId,
    });
    res.status(201).json({ ok: true, data });
  }),

  recuse: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof caseIdParamSchema>;
    const body = req.body as z.infer<typeof recusalSchema>;
    const data = await casesService.recuseAndEscalate({
      complaintId: id,
      user: req.authUser!,
      excludedUserId: body.excludedUserId,
      escalatedToId: body.escalatedToId,
      reason: body.reason,
    });
    res.status(201).json({ ok: true, data });
  }),

  addAction: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof caseIdParamSchema>;
    const body = req.body as z.infer<typeof addActionSchema>;
    const data = await casesService.addAction({
      complaintId: id,
      user: req.authUser!,
      actionType: body.actionType,
      details: body.details,
    });
    res.status(201).json({ ok: true, data });
  }),

  addReferral: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof caseIdParamSchema>;
    const body = req.body as z.infer<typeof addReferralSchema>;
    const data = await casesService.addReferral({
      complaintId: id,
      user: req.authUser!,
      referralType: body.referralType,
      destination: body.destination,
      reason: body.reason,
    });
    res.status(201).json({ ok: true, data });
  }),

  sendMessage: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof caseIdParamSchema>;
    const body = req.body as z.infer<typeof sendStaffMessageSchema>;
    const data = await casesService.sendMessage({
      complaintId: id,
      user: req.authUser!,
      content: body.content,
    });
    res.status(201).json({ ok: true, data });
  }),
};
