import type { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import { usersService } from './users.service';

export const userIdParamSchema = z.object({
  id: z.string().uuid('Identificador de usuario inválido'),
});

export const createUserSchema = z
  .object({
    email: z.string().trim().email(),
    fullName: z.string().trim().min(3).max(150),
    roleId: z.string().uuid(),
    password: z.string().min(10).max(128),
  })
  .strict();

export const updateUserSchema = z
  .object({
    fullName: z.string().trim().min(3).max(150).optional(),
    roleId: z.string().uuid().optional(),
    isActive: z.boolean().optional(),
    resetPassword: z.string().min(10).max(128).optional(),
  })
  .strict();

export const usersController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const users = await usersService.listUsers(req.authUser!.institutionId);
    res.json({ ok: true, data: users });
  }),

  listAssignable: asyncHandler(async (req: Request, res: Response) => {
    const staff = await usersService.listAssignableStaff(req.authUser!.institutionId);
    res.json({ ok: true, data: staff });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof createUserSchema>;
    const user = await usersService.createUser({
      institutionId: req.authUser!.institutionId,
      actorUserId: req.authUser!.userId,
      ...body,
    });
    res.status(201).json({ ok: true, data: user });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof userIdParamSchema>;
    const body = req.body as z.infer<typeof updateUserSchema>;
    const user = await usersService.updateUser({
      userId: id,
      institutionId: req.authUser!.institutionId,
      actorUserId: req.authUser!.userId,
      ...body,
    });
    res.json({ ok: true, data: user });
  }),
};
