import { PrismaClient } from '@prisma/client';
import { hashSecret } from '../src/utils/crypto';

const prisma = new PrismaClient();

const PERMISSIONS = [
  { code: 'case:read', description: 'Leer expedientes autorizados' },
  { code: 'case:triage', description: 'Recibir y clasificar denuncias nuevas (triaje)' },
  { code: 'case:manage', description: 'Cambiar estado, prioridad y registrar actuaciones' },
  { code: 'case:assign', description: 'Asignar o reasignar responsables de un caso' },
  { code: 'case:refer', description: 'Registrar derivaciones internas o externas' },
  { code: 'case:message', description: 'Enviar mensajes al reportante en casos asignados' },
  { code: 'case:recuse', description: 'Registrar recusación o escalar por conflicto de intereses' },
  { code: 'case:supervise_escalated', description: 'Supervisar casos escalados por conflicto de intereses' },
  { code: 'case:view_person_pii', description: 'Ver datos personales aislados de personas involucradas' },
  { code: 'evidence:read', description: 'Descargar evidencias de casos autorizados' },
  { code: 'admin:users', description: 'Gestionar usuarios institucionales' },
  { code: 'admin:roles', description: 'Gestionar roles y permisos' },
  { code: 'admin:categories', description: 'Configurar categorías de denuncia' },
  { code: 'audit:read', description: 'Consultar bitácora de auditoría' },
];

const ROLE_MATRIX: Record<string, { name: string; description: string; permissions: string[] }> = {
  DOCENTE_AUTORIZADO: {
    name: 'Docente autorizado',
    description: 'Acceso limitado a los casos que le sean asignados explícitamente',
    permissions: ['case:read', 'case:manage', 'case:message', 'case:recuse', 'evidence:read'],
  },
  DECE: {
    name: 'Personal DECE',
    description: 'Recepción, triaje, clasificación, seguimiento y derivación de casos',
    permissions: [
      'case:read',
      'case:triage',
      'case:manage',
      'case:assign',
      'case:refer',
      'case:message',
      'case:recuse',
      'case:view_person_pii',
      'evidence:read',
    ],
  },
  AUTORIDAD: {
    name: 'Autoridad institucional',
    description: 'Supervisión de casos escalados, resolución de recusaciones y seguimiento institucional',
    permissions: [
      'case:read',
      'case:manage',
      'case:assign',
      'case:refer',
      'case:message',
      'case:recuse',
      'case:supervise_escalated',
      'case:view_person_pii',
      'evidence:read',
      'audit:read',
    ],
  },
  ADMIN: {
    name: 'Administrador del sistema',
    description: 'Gestión técnica de usuarios, roles, categorías y auditoría (sin acceso a expedientes)',
    permissions: ['admin:users', 'admin:roles', 'admin:categories', 'audit:read'],
  },
};

const INITIAL_CATEGORIES = [
  { name: 'Acoso escolar o intimidación', displayOrder: 1 },
  { name: 'Ciberacoso o violencia digital', displayOrder: 2 },
  { name: 'Maltrato verbal o psicológico', displayOrder: 3 },
  { name: 'Agresión física', displayOrder: 4 },
  { name: 'Acoso o violencia sexual', displayOrder: 5 },
  { name: 'Otra situación que afecta la integridad', displayOrder: 6 },
];

async function main() {
  const institution = await prisma.institution.upsert({
    where: { code: 'INST-DEFAULT' },
    update: {},
    create: {
      code: 'INST-DEFAULT',
      name: 'Institución Educativa (Pendiente de validación institucional)',
      retentionDays: 1825,
    },
  });

  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { description: perm.description },
      create: perm,
    });
  }

  const allPerms = await prisma.permission.findMany();
  const permByCode = new Map(allPerms.map((p) => [p.code, p.id]));

  for (const [code, config] of Object.entries(ROLE_MATRIX)) {
    const role = await prisma.role.upsert({
      where: { code },
      update: { name: config.name, description: config.description },
      create: { code, name: config.name, description: config.description },
    });

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    for (const permCode of config.permissions) {
      const permId = permByCode.get(permCode);
      if (permId) {
        await prisma.rolePermission.create({
          data: { roleId: role.id, permissionId: permId },
        });
      }
    }
  }

  for (const cat of INITIAL_CATEGORIES) {
    await prisma.complaintCategory.upsert({
      where: { institutionId_name: { institutionId: institution.id, name: cat.name } },
      update: { displayOrder: cat.displayOrder },
      create: {
        institutionId: institution.id,
        name: cat.name,
        displayOrder: cat.displayOrder,
      },
    });
  }

  // Opcional: crear usuario administrador inicial solo si se provee por variable de entorno
  const seedAdminEmail = process.env.SEED_ADMIN_EMAIL;
  const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (seedAdminEmail && seedAdminPassword) {
    const adminRole = await prisma.role.findUnique({ where: { code: 'ADMIN' } });
    if (adminRole) {
      const passwordHash = await hashSecret(seedAdminPassword);
      await prisma.user.upsert({
        where: { email: seedAdminEmail },
        update: {},
        create: {
          institutionId: institution.id,
          roleId: adminRole.id,
          email: seedAdminEmail,
          fullName: 'Administrador del Sistema',
          passwordHash,
        },
      });
    }
  }

  console.log('Seed completado correctamente.');
}

main()
  .catch((err) => {
    console.error('Error en seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
