import type { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import { rolesService } from './roles.service';

export const roleIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const updateRolePermissionsSchema = z
  .object({
    permissionIds: z.array(z.string().uuid()),
  })
  .strict();

export const rolesController = {
  listRoles: asyncHandler(async (_req: Request, res: Response) => {
    const data = await rolesService.listRoles();
    res.json({ ok: true, data });
  }),

  listPermissions: asyncHandler(async (_req: Request, res: Response) => {
    const data = await rolesService.listPermissions();
    res.json({ ok: true, data });
  }),

  updatePermissions: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as z.infer<typeof roleIdParamSchema>;
    const { permissionIds } = req.body as z.infer<typeof updateRolePermissionsSchema>;

    const data = await rolesService.updateRolePermissions({
      roleId: id,
      permissionIds,
      institutionId: req.authUser!.institutionId,
      actorUserId: req.authUser!.userId,
    });

    res.json({ ok: true, data });
  }),
};
