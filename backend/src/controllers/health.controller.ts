import type { Request, Response } from 'express';
import { prisma } from '../config/prisma';

export async function getHealth(_req: Request, res: Response): Promise<void> {
  let databaseStatus: 'connected' | 'disconnected' = 'disconnected';

  try {
    await prisma.$queryRaw`SELECT 1`;
    databaseStatus = 'connected';
  } catch {
    databaseStatus = 'disconnected';
  }

  const isHealthy = databaseStatus === 'connected';

  res.status(isHealthy ? 200 : 503).json({
    ok: isHealthy,
    service: 'tesis-denuncias-backend',
    database: databaseStatus,
    timestamp: new Date().toISOString(),
  });
}
