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
    update: vi.fn(),
  },
  caseRecusal: {
    findFirst: vi.fn(),
  },
  assignment: {
    findFirst: vi.fn(),
    create: vi.fn(),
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
  caseAction: {
    create: vi.fn(),
  },
  caseMessage: {
    create: vi.fn(),
  },
  evidence: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock('../../src/config/prisma', () => ({
  prisma: mockPrisma,
}));

import { createApp } from '../../src/app';
import { hashSecret } from '../../src/utils/crypto';

const app = createApp();

function mockSession(params: {
  sessionId: string;
  userId: string;
  roleCode: string;
  permissions: string[];
}) {
  mockPrisma.session.findUnique.mockResolvedValueOnce({
    id: params.sessionId,
    revokedAt: null,
    expiresAt: new Date(Date.now() + 3600_000),
    lastActivityAt: new Date(),
    user: {
      id: params.userId,
      institutionId: 'inst-1',
      email: `${params.roleCode.toLowerCase()}@inst.edu`,
      fullName: `Usuario ${params.roleCode}`,
      isActive: true,
      role: {
        code: params.roleCode,
        name: params.roleCode,
        permissions: params.permissions.map((code) => ({ permission: { code } })),
      },
    },
  });
}

describe('Backend Workflows & Security Verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.auditLog.create.mockResolvedValue({ id: 'audit-1' });
  });

  it('authenticates institutional user with Argon2id, sets HttpOnly cookie, and logs out', async () => {
    const passwordHash = await hashSecret('ClaveSegura#2026');
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'user-dece-1',
      institutionId: 'inst-1',
      email: 'dece@inst.edu',
      fullName: 'Especialista DECE',
      passwordHash,
      isActive: true,
      role: {
        code: 'DECE',
        name: 'Personal DECE',
        permissions: [{ permission: { code: 'case:read' } }],
      },
    });
    mockPrisma.session.create.mockResolvedValueOnce({ id: 'sess-new' });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'dece@inst.edu',
      password: 'ClaveSegura#2026',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.ok).toBe(true);
    expect(loginRes.body.user.roleCode).toBe('DECE');
    const cookies = loginRes.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.includes('tesis_sid=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.includes('tesis_csrf='))).toBe(true);

    // Logout con cookie de sesión y CSRF válido
    mockSession({
      sessionId: 'sess-new',
      userId: 'user-dece-1',
      roleCode: 'DECE',
      permissions: ['case:read'],
    });
    mockPrisma.session.updateMany.mockResolvedValueOnce({ count: 1 });

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', ['tesis_sid=sess-new', `tesis_csrf=${loginRes.body.csrfToken}`])
      .set('X-CSRF-Token', loginRes.body.csrfToken);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.ok).toBe(true);
  });

  it('blocks ADMIN role from reading confidential case files (privilege separation)', async () => {
    const complaintId = '11111111-1111-4111-8111-111111111111';
    mockSession({
      sessionId: 'sess-admin',
      userId: 'user-admin',
      roleCode: 'ADMIN',
      permissions: ['admin:users', 'admin:roles', 'admin:categories', 'audit:read'],
    });

    const res = await request(app)
      .get(`/api/cases/${complaintId}`)
      .set('Cookie', ['tesis_sid=sess-admin']);

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('blocks unassigned teacher from viewing another case (per-case authorization)', async () => {
    const complaintId = '11111111-1111-4111-8111-111111111111';
    mockSession({
      sessionId: 'sess-docente',
      userId: 'user-docente-1',
      roleCode: 'DOCENTE_AUTORIZADO',
      permissions: ['case:read', 'case:manage'],
    });

    mockPrisma.complaint.findUnique.mockResolvedValueOnce({
      id: complaintId,
      institutionId: 'inst-1',
      status: 'ASSIGNED',
    });
    mockPrisma.caseRecusal.findFirst.mockResolvedValueOnce(null);
    mockPrisma.assignment.findFirst.mockResolvedValueOnce(null);

    const res = await request(app)
      .get(`/api/cases/${complaintId}`)
      .set('Cookie', ['tesis_sid=sess-docente']);

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('locks tracking access after 5 failed attempts (brute-force protection)', async () => {
    const secretHash = await hashSecret('AAAA-BBBB-CCCC-DDDD');
    mockPrisma.trackingCredential.findUnique.mockResolvedValueOnce({
      id: 'cred-1',
      complaintId: 'comp-1',
      trackingCode: 'DEN-2026-ABC234',
      secretHash,
      failedAttempts: 4,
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

    const res401 = await request(app).post('/api/public/tracking/status').send({
      trackingCode: 'DEN-2026-ABC234',
      privateCredential: 'WRONG-CRED-0000-0000',
    });
    expect(res401.status).toBe(401);

    // Sexto intento cuando lockedUntil está en el futuro
    mockPrisma.trackingCredential.findUnique.mockResolvedValueOnce({
      id: 'cred-1',
      complaintId: 'comp-1',
      trackingCode: 'DEN-2026-ABC234',
      secretHash,
      failedAttempts: 5,
      lockedUntil: new Date(Date.now() + 10 * 60_000),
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

    const res429 = await request(app).post('/api/public/tracking/status').send({
      trackingCode: 'DEN-2026-ABC234',
      privateCredential: 'AAAA-BBBB-CCCC-DDDD',
    });
    expect(res429.status).toBe(429);
    expect(res429.body.code).toBe('TOO_MANY_REQUESTS');
  });

  it('allows anonymous reporter messaging when tracking credentials are valid', async () => {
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
        status: 'IN_REVIEW',
        createdAt: new Date(),
        updatedAt: new Date(),
        category: { name: 'Acoso' },
        statusHistory: [],
        messages: [],
      },
    });
    mockPrisma.trackingCredential.update.mockResolvedValueOnce({});
    mockPrisma.caseMessage.create.mockResolvedValueOnce({
      id: 'msg-1',
      senderType: 'REPORTER',
      content: 'Mensaje de seguimiento ficticio',
      createdAt: new Date(),
    });

    const res = await request(app).post('/api/public/tracking/messages').send({
      trackingCode: 'DEN-2026-ABC234',
      privateCredential: 'AAAA-BBBB-CCCC-DDDD',
      content: 'Mensaje de seguimiento ficticio',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.senderType).toBe('REPORTER');
  });

  it('rejects disallowed disguised executable files on public complaint upload', async () => {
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

    const fakeExecutable = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0, 0, 0, 0, 0, 0, 0, 0]);
    const res = await request(app)
      .post('/api/public/complaints')
      .field('categoryId', categoryId)
      .field('description', 'Descripción ficticia suficientemente larga para validar subida.')
      .attach('evidences', fakeExecutable, 'documento_falso.pdf');

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('BAD_REQUEST');
  });

  it('allows authorized staff to change case status and records history & audit', async () => {
    const complaintId = '11111111-1111-4111-8111-111111111111';
    mockSession({
      sessionId: 'sess-dece',
      userId: 'user-dece',
      roleCode: 'DECE',
      permissions: ['case:manage'],
    });
    mockPrisma.complaint.findUnique
      .mockResolvedValueOnce({ id: complaintId, institutionId: 'inst-1', status: 'ASSIGNED' })
      .mockResolvedValueOnce({
        id: complaintId,
        institutionId: 'inst-1',
        status: 'ASSIGNED',
        priority: 'MEDIUM',
        categoryId: 'cat-1',
      });
    mockPrisma.caseRecusal.findFirst.mockResolvedValueOnce(null);
    mockPrisma.assignment.findFirst.mockResolvedValueOnce({ id: 'assign-1' });
    mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        complaint: {
          update: vi.fn().mockResolvedValue({ id: complaintId, status: 'IN_FOLLOWUP' }),
        },
        caseStatusHistory: { create: vi.fn().mockResolvedValue({}) },
      }),
    );

    const res = await request(app)
      .patch(`/api/cases/${complaintId}/status`)
      .set('Cookie', ['tesis_sid=sess-dece', 'tesis_csrf=csrf-123'])
      .set('X-CSRF-Token', 'csrf-123')
      .send({
        status: 'IN_FOLLOWUP',
        reason: 'Inicio de seguimiento institucional de prueba',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('IN_FOLLOWUP');
    expect(mockPrisma.auditLog.create).toHaveBeenCalled();
  });

  it('allows audit:read user to query audit logs and blocks unauthorized download of evidence', async () => {
    mockSession({
      sessionId: 'sess-admin',
      userId: 'user-admin',
      roleCode: 'ADMIN',
      permissions: ['audit:read'],
    });
    mockPrisma.auditLog.findMany.mockResolvedValueOnce([
      { id: 'aud-1', action: 'AUTH_LOGIN_SUCCESS', outcome: 'SUCCESS', createdAt: new Date() },
    ]);
    mockPrisma.auditLog.count.mockResolvedValueOnce(1);

    const auditRes = await request(app)
      .get('/api/audit')
      .set('Cookie', ['tesis_sid=sess-admin']);

    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data).toHaveLength(1);

    // Descarga directa de evidencia sin sesión -> 401
    const unauthDownload = await request(app).get(
      '/api/evidences/44444444-4444-4444-8444-444444444444/download',
    );
    expect(unauthDownload.status).toBe(401);
  });

  it('does not expose stack traces on unexpected internal errors', async () => {
    mockPrisma.$queryRaw.mockRejectedValueOnce(new Error('DB connection string secret leaked'));
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(503);
    expect(JSON.stringify(healthRes.body)).not.toContain('secret leaked');
  });
});
