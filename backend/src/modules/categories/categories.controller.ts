import type { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import { categoriesService } from './categories.service';

export const categoryIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(3).max(120),
    description: z.string().trim().max(500).optional(),
    displayOrder: z.coerce.number().int().min(0).default(0),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    isActive: z.boolean().optional(),
    displayOrder: z.coerce.number().int().min(0).optional(),
  })
  .strict();

export const categoriesController = {
  listPublic: asyncHandler(async (_req: Request, res: Response) => {
    const data = await categoriesService.listPublic();
    res.json({ ok: true, data });
  }),

  listAdmin: asyncHandler(async (req: Request, res: Response) => {
    const data = await categoriesService.listAdmin(req.authUser!.institutionId);
    res.json({ ok: true, data });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof createCategorySchema>;
    const data = await categoriesService.create({
      institutionId: req.authUser!.institutionId,
      actorUserId: req.authUser!.userId,
      ...body,
    });
    res.status(201).json({ ok: true, data });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof categoryIdParamSchema>;
    const body = req.body as z.infer<typeof updateCategorySchema>;
    const data = await categoriesService.update({
      id,
      institutionId: req.authUser!.institutionId,
      actorUserId: req.authUser!.userId,
      ...body,
    });
    res.json({ ok: true, data });
  }),
};
