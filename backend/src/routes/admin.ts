import { Router } from 'express';
import { authenticate, requireRoles, AuthRequest } from '../middleware/auth.js';
import { prisma } from '../utils/prisma.js';
import { hashPassword } from '../utils/password.js';

const router = Router();
router.use(authenticate, requireRoles('admin'));

router.get('/dashboard', async (_req, res) => {
  const [schools, users, students, teachers, directors, activeUsers] = await Promise.all([
    prisma.school.count(),
    prisma.user.count(),
    prisma.user.count({ where: { role: 'student' } }),
    prisma.user.count({ where: { role: 'teacher' } }),
    prisma.user.count({ where: { role: 'director' } }),
    prisma.user.count({ where: { isActive: true } }),
  ]);

  let dbStatus = 'ok';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = 'error';
  }

  res.json({
    schools,
    users,
    students,
    teachers,
    directors,
    activeUsers,
    serverStatus: 'ok',
    databaseStatus: dbStatus,
    apiStatus: 'ok',
  });
});

router.get('/schools', async (_req, res) => {
  const list = await prisma.school.findMany({
    include: {
      _count: { select: { users: true, classes: true } },
    },
  });
  res.json(list);
});

router.post('/schools', async (req, res) => {
  const { name, address } = req.body;
  const school = await prisma.school.create({ data: { name, address } });
  res.status(201).json(school);
});

router.patch('/schools/:id', async (req, res) => {
  const { isActive, name, address } = req.body;
  const school = await prisma.school.update({
    where: { id: req.params.id },
    data: { isActive, name, address },
  });
  res.json(school);
});

router.get('/users', async (req, res) => {
  const { role, schoolId } = req.query;
  const users = await prisma.user.findMany({
    where: {
      ...(role ? { role: role as any } : {}),
      ...(schoolId ? { schoolId: String(schoolId) } : {}),
    },
    select: {
      id: true,
      login: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      schoolId: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json(users);
});

router.patch('/users/:id/role', async (req: AuthRequest, res) => {
  const { role } = req.body;
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { role },
  });
  await prisma.auditLog.create({
    data: {
      userId: req.user!.id,
      action: 'change_role',
      entity: 'user',
      entityId: user.id,
      metadata: { newRole: role },
    },
  });
  res.json(user);
});

router.patch('/users/:id/block', async (req: AuthRequest, res) => {
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { isActive: false },
  });
  await prisma.auditLog.create({
    data: {
      userId: req.user!.id,
      action: 'block_user',
      entity: 'user',
      entityId: user.id,
    },
  });
  res.json(user);
});

router.post('/directors', async (req, res) => {
  const { firstName, lastName, login, schoolId, password } = req.body;
  const passwordHash = await hashPassword(password || 'Director123!');
  const user = await prisma.user.create({
    data: {
      login,
      passwordHash,
      firstName,
      lastName,
      role: 'director',
      schoolId,
      mustChangePassword: true,
      director: { create: { schoolId } },
    },
  });
  res.status(201).json(user);
});

router.get('/audit-logs', async (req, res) => {
  const logs = await prisma.auditLog.findMany({
    include: { user: { select: { login: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json(logs);
});

router.get('/settings', async (_req, res) => {
  const settings = await prisma.systemSetting.findMany();
  res.json(settings);
});

router.put('/settings/:key', async (req, res) => {
  const { value } = req.body;
  const setting = await prisma.systemSetting.upsert({
    where: { key: req.params.key },
    create: { key: req.params.key, value },
    update: { value },
  });
  res.json(setting);
});

export default router;
