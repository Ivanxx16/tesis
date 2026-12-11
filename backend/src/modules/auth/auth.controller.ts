import type { Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { asyncHandler } from '../../utils/asyncHandler';
import { generateOpaqueToken } from '../../utils/crypto';
import { authService } from './auth.service';

export const loginSchema = z
  .object({
    email: z.string().trim().email('Correo electrónico inválido'),
    password: z.string().min(1, 'Contraseña obligatoria').max(128),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z
      .string()
      .min(10, 'La nueva contraseña debe tener al menos 10 caracteres')
      .max(128),
  })
  .strict();

function cookieBaseOptions() {
  return {
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  };
}

export const authController = {
  login: asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const result = await authService.login(email, password);

    res.cookie(env.SESSION_COOKIE_NAME, result.sessionId, {
      ...cookieBaseOptions(),
      httpOnly: true,
      expires: result.expiresAt,
    });

    res.cookie(env.CSRF_COOKIE_NAME, result.csrfToken, {
      ...cookieBaseOptions(),
      httpOnly: false,
      expires: result.expiresAt,
    });

    res.json({
      ok: true,
      user: result.user,
      csrfToken: result.csrfToken,
    });
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    const authUser = req.authUser!;
    await authService.logout(authUser.sessionId, authUser.institutionId, authUser.userId);

    res.clearCookie(env.SESSION_COOKIE_NAME, cookieBaseOptions());
    res.clearCookie(env.CSRF_COOKIE_NAME, cookieBaseOptions());

    res.json({ ok: true });
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    const authUser = req.authUser!;
    let csrfToken = req.cookies?.[env.CSRF_COOKIE_NAME] as string | undefined;

    if (!csrfToken) {
      csrfToken = generateOpaqueToken(24);
      res.cookie(env.CSRF_COOKIE_NAME, csrfToken, {
        ...cookieBaseOptions(),
        httpOnly: false,
      });
    }

    res.json({
      ok: true,
      user: {
        id: authUser.userId,
        institutionId: authUser.institutionId,
        email: authUser.email,
        fullName: authUser.fullName,
        roleCode: authUser.roleCode,
        roleName: authUser.roleName,
        permissions: authUser.permissions,
      },
      csrfToken,
    });
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    const authUser = req.authUser!;
    const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;

    await authService.changePassword({
      userId: authUser.userId,
      institutionId: authUser.institutionId,
      sessionId: authUser.sessionId,
      currentPassword,
      newPassword,
    });

    res.json({ ok: true, message: 'Contraseña actualizada correctamente' });
  }),
};
