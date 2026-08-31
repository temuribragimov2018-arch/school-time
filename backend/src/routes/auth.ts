import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken } from '../utils/jwt.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

function errMsg(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) return String((e as any).message);
  return String(e);
}

const registerSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  middleName: z.string().optional(),
  className: z.string().min(1),
  password: z.string().min(6),
  confirmPassword: z.string().min(6),
});

router.post('/register', async (req, res) => {
  try {
    const data = registerSchema.parse(req.body);
    if (data.password !== data.confirmPassword) {
      return res.status(400).json({ error: 'Пароли не совпадают' });
    }

    let school = await prisma.school.findFirst({ where: { isActive: true } });
    if (!school) {
      school = await prisma.school.create({
        data: { name: 'School Time School' },
      });
    }

    let cls = await prisma.class.findFirst({
      where: { name: data.className, schoolId: school.id },
    });
    if (!cls) {
      const code =
        data.className.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8) +
        '-' +
        Math.random().toString(36).slice(2, 6).toUpperCase();
      cls = await prisma.class.create({
        data: {
          name: data.className,
          classCode: code,
          schoolId: school.id,
        },
      });
    }

    const year = new Date().getFullYear();
    const count = await prisma.student.count();
    const studentId = `ST-${year}-${String(count + 1).padStart(5, '0')}`;
    const login = studentId.toLowerCase();

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        login,
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        middleName: data.middleName || null,
        role: 'student',
        schoolId: school.id,
        student: {
          create: {
            studentId,
            classId: cls.id,
          },
        },
      },
      include: { student: true },
    });

    try {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'register',
          entity: 'user',
          entityId: user.id,
          metadata: { role: 'student', studentId },
        },
      });
    } catch (_) {
      /* audit optional */
    }

    const token = signToken({
      userId: user.id,
      role: user.role,
      schoolId: user.schoolId,
    });

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        login: user.login,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        studentId: user.student?.studentId,
        mustChangePassword: user.mustChangePassword,
      },
    });
  } catch (e: any) {
    console.error('REGISTER ERROR:', e);
    if (e?.name === 'ZodError') {
      return res.status(400).json({ error: 'Проверьте заполнение полей', details: e.errors });
    }
    if (e?.code === 'P2002') {
      return res.status(400).json({ error: 'Пользователь уже существует' });
    }
    if (e?.code === 'P2021' || e?.code === 'P2022' || String(e?.message || '').includes('does not exist')) {
      return res.status(503).json({
        error: 'База данных не инициализирована. Перезапустите сервис.',
        detail: errMsg(e),
      });
    }
    return res.status(500).json({ error: 'Registration failed', detail: errMsg(e) });
  }
});

const loginSchema = z.object({
  login: z.string().min(1),
  password: z.string().min(1),
});

router.post('/login', async (req, res) => {
  try {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { login: data.login.trim() },
      include: {
        student: true,
        teacher: true,
        director: true,
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }

    const ok = await verifyPassword(data.password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }

    try {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'login',
          entity: 'user',
          entityId: user.id,
          ip: req.ip,
        },
      });
    } catch (_) {
      /* optional */
    }

    const token = signToken({
      userId: user.id,
      role: user.role,
      schoolId: user.schoolId,
    });

    return res.json({
      token,
      user: {
        id: user.id,
        login: user.login,
        firstName: user.firstName,
        lastName: user.lastName,
        middleName: user.middleName,
        role: user.role,
        schoolId: user.schoolId,
        studentId: user.student?.studentId,
        teacherId: user.teacher?.teacherId,
        mustChangePassword: user.mustChangePassword,
        avatarUrl: user.avatarUrl,
      },
    });
  } catch (e: any) {
    console.error('LOGIN ERROR:', e);
    if (e?.name === 'ZodError') {
      return res.status(400).json({ error: 'Проверьте логин и пароль' });
    }
    if (e?.code === 'P2021' || String(e?.message || '').includes('does not exist')) {
      return res.status(503).json({
        error: 'База данных не инициализирована. Перезапустите сервис.',
        detail: errMsg(e),
      });
    }
    return res.status(500).json({ error: 'Login failed', detail: errMsg(e) });
  }
});

router.get('/me', authenticate, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        student: { include: { class: true } },
        teacher: true,
        director: true,
        school: true,
      },
    });
    if (!user) return res.status(404).json({ error: 'Not found' });

    return res.json({
      id: user.id,
      login: user.login,
      firstName: user.firstName,
      lastName: user.lastName,
      middleName: user.middleName,
      role: user.role,
      schoolId: user.schoolId,
      schoolName: user.school?.name,
      studentId: user.student?.studentId,
      className: user.student?.class?.name,
      classId: user.student?.classId,
      teacherId: user.teacher?.teacherId,
      mustChangePassword: user.mustChangePassword,
      avatarUrl: user.avatarUrl,
    });
  } catch (e: any) {
    console.error('ME ERROR:', e);
    return res.status(500).json({ error: errMsg(e) });
  }
});

router.post('/change-password', authenticate, async (req: AuthRequest, res) => {
  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(6),
  });
  try {
    const data = schema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) return res.status(404).json({ error: 'Not found' });

    const ok = await verifyPassword(data.currentPassword, user.passwordHash);
    if (!ok) return res.status(400).json({ error: 'Неверный текущий пароль' });

    const passwordHash = await hashPassword(data.newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, mustChangePassword: false },
    });

    return res.json({ success: true });
  } catch (e: any) {
    if (e?.name === 'ZodError') return res.status(400).json({ error: e.errors });
    return res.status(500).json({ error: errMsg(e) });
  }
});

export default router;
