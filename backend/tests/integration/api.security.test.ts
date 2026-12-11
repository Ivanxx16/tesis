import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPrisma = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  session: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  user: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
  },
  complaint: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
  },
  caseRecusal: {
    findFirst: vi.fn(),
  },
  assignment: {
    findFirst: vi.fn(),
  },
  institution: {
    findFirst: vi.fn(),
  },
  complaintCategory: {
    findFirst: vi.fn(),
  },
  trackingCredential: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  caseStatusHistory: {
    create: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock('../../src/config/prisma', () => ({
  prisma: mockPrisma,
}));

import { createApp } from '../../src/app';
import { hashSecret } from '../../src/utils/crypto';

const app = createApp();

describe('API Security & Authorization Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.auditLog.create.mockResolvedValue({ id: 'audit-1' });
  });

  it('GET /api/health returns 200 when database responds', async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([1]);
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.database).toBe('connected');
  });

  it('blocks unauthenticated access to protected endpoints with 401', async () => {
    const res = await request(app).get('/api/cases');
    expect(res.status).toBe(401);
    expect(res.body.ok).toBe(false);
  });

  it('enforces RBAC: rejects user without admin:users on GET /api/users with 403', async () => {
    mockPrisma.session.findUnique.mockResolvedValueOnce({
      id: 'sess-docente',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 3600_000),
      lastActivityAt: new Date(),
      user: {
        id: 'user-docente',
        institutionId: 'inst-1',
        email: 'docente@inst.edu',
        fullName: 'Docente Prueba',
        isActive: true,
        role: {
          code: 'DOCENTE_AUTORIZADO',
          name: 'Docente autorizado',
          permissions: [{ permission: { code: 'case:read' } }],
        },
      },
    });

    const res = await request(app)
      .get('/api/users')
      .set('Cookie', ['tesis_sid=sess-docente']);

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('enforces per-case isolation: blocks recused user from viewing case (403)', async () => {
    const complaintId = '11111111-1111-4111-8111-111111111111';
    mockPrisma.session.findUnique.mockResolvedValueOnce({
      id: 'sess-dece',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 3600_000),
      lastActivityAt: new Date(),
      user: {
        id: 'user-dece',
        institutionId: 'inst-1',
        email: 'dece@inst.edu',
        fullName: 'Personal DECE',
        isActive: true,
        role: {
          code: 'DECE',
          name: 'Personal DECE',
          permissions: [{ permission: { code: 'case:read' } }, { permission: { code: 'case:triage' } }],
        },
      },
    });

    mockPrisma.complaint.findUnique.mockResolvedValueOnce({
      id: complaintId,
      institutionId: 'inst-1',
      status: 'ASSIGNED',
    });
    mockPrisma.caseRecusal.findFirst.mockResolvedValueOnce({ id: 'recusal-1' });

    const res = await request(app)
      .get(`/api/cases/${complaintId}`)
      .set('Cookie', ['tesis_sid=sess-dece']);

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('recusación');
  });

  it('prevents assigning a user who has a conflict-of-interest recusal (409)', async () => {
    const complaintId = '11111111-1111-4111-8111-111111111111';
    const targetUserId = '22222222-2222-4222-8222-222222222222';

    mockPrisma.session.findUnique.mockResolvedValueOnce({
      id: 'sess-dece',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 3600_000),
      lastActivityAt: new Date(),
      user: {
        id: 'user-dece',
        institutionId: 'inst-1',
        email: 'dece@inst.edu',
        fullName: 'Personal DECE',
        isActive: true,
        role: {
          code: 'DECE',
          name: 'Personal DECE',
          permissions: [
            { permission: { code: 'case:assign' } },
            { permission: { code: 'case:triage' } },
          ],
        },
      },
    });

    mockPrisma.complaint.findUnique
      .mockResolvedValueOnce({ id: complaintId, institutionId: 'inst-1', status: 'RECEIVED' })
      .mockResolvedValueOnce({
        id: complaintId,
        institutionId: 'inst-1',
        status: 'RECEIVED',
        priority: 'MEDIUM',
        categoryId: 'cat-1',
      });
    mockPrisma.caseRecusal.findFirst
      .mockResolvedValueOnce(null) // actor not recused
      .mockResolvedValueOnce({ id: 'recusal-target' }); // target user IS recused
    mockPrisma.assignment.findFirst.mockResolvedValueOnce(null);
    mockPrisma.user.findFirst.mockResolvedValueOnce({ id: targetUserId, fullName: 'Docente Recusado' });

    const res = await request(app)
      .post(`/api/cases/${complaintId}/assignments`)
      .set('Cookie', ['tesis_sid=sess-dece', 'tesis_csrf=csrf-token-123'])
      .set('X-CSRF-Token', 'csrf-token-123')
      .send({ userId: targetUserId });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('CONFLICT');
  });

  it('enforces CSRF protection on cookie-authenticated mutations', async () => {
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', ['tesis_sid=sess-any', 'tesis_csrf=valid-token']);

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('CSRF');
  });

  it('allows anonymous complaint submission without user account and returns tracking credentials', async () => {
    const categoryId = '33333333-3333-4333-8333-333333333333';
    mockPrisma.institution.findFirst.mockResolvedValueOnce({ id: 'inst-1', retentionDays: 1825 });
    mockPrisma.complaintCategory.findFirst.mockResolvedValueOnce({ id: categoryId, name: 'Acoso' });
    mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        complaint: {
          create: vi.fn().mockResolvedValue({
            id: 'comp-1',
            institutionId: 'inst-1',
            status: 'RECEIVED',
            createdAt: new Date(),
          }),
        },
        trackingCredential: { create: vi.fn().mockResolvedValue({}) },
        caseStatusHistory: { create: vi.fn().mockResolvedValue({}) },
        complaintPerson: { create: vi.fn() },
        complaintPersonIdentity: { create: vi.fn() },
      }),
    );

    const res = await request(app).post('/api/public/complaints').send({
      categoryId,
      description: 'Descripción detallada de prueba de una situación reportada de forma anónima.',
    });

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.trackingCode).toMatch(/^DEN-\d{4}-[A-Z2-9]{6}$/);
    expect(res.body.data.privateCredential).toBeTruthy();
  });

  it('rejects invalid tracking credentials with generic 401 error', async () => {
    const secretHash = await hashSecret('AAAA-BBBB-CCCC-DDDD');
    mockPrisma.trackingCredential.findUnique.mockResolvedValueOnce({
      id: 'cred-1',
      complaintId: 'comp-1',
      trackingCode: 'DEN-2026-ABC234',
      secretHash,
      failedAttempts: 0,
      lockedUntil: null,
      complaint: {
        id: 'comp-1',
        institutionId: 'inst-1',
        status: 'RECEIVED',
        createdAt: new Date(),
        updatedAt: new Date(),
        category: { name: 'Acoso' },
        statusHistory: [],
        messages: [],
      },
    });
    mockPrisma.trackingCredential.update.mockResolvedValueOnce({});

    const res = await request(app).post('/api/public/tracking/status').send({
      trackingCode: 'DEN-2026-ABC234',
      privateCredential: 'WRONG-CRED-0000-0000',
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Código de denuncia o credencial privada inválidos');
  });
});
