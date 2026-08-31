import { Router } from 'express';
import { authenticate, requireRoles, AuthRequest } from '../middleware/auth.js';
import { prisma } from '../utils/prisma.js';
import { hashPassword } from '../utils/password.js';

const router = Router();
router.use(authenticate, requireRoles('director'));

router.get('/dashboard', async (req: AuthRequest, res) => {
  const schoolId = req.user!.schoolId;
  if (!schoolId) return res.status(400).json({ error: 'No school' });

  const [students, teachers, classes, avgGrade, attendance] = await Promise.all([
    prisma.student.count({ where: { user: { schoolId } } }),
    prisma.teacher.count({ where: { user: { schoolId } } }),
    prisma.class.count({ where: { schoolId, isArchived: false } }),
    prisma.grade.aggregate({
      where: { student: { user: { schoolId } } },
      _avg: { value: true },
    }),
    prisma.attendance.groupBy({
      by: ['status'],
      where: { student: { user: { schoolId } } },
      _count: true,
    }),
  ]);

  res.json({
    stats: {
      students,
      teachers,
      classes,
      averageGrade: avgGrade._avg.value ? Number(avgGrade._avg.value.toFixed(2)) : null,
      attendance,
    },
  });
});

router.get('/teachers', async (req: AuthRequest, res) => {
  const list = await prisma.teacher.findMany({
    where: { user: { schoolId: req.user!.schoolId || undefined } },
    include: {
      user: true,
      teacherSubjects: { include: { subject: true } },
    },
  });
  res.json(list);
});

router.post('/teachers', async (req: AuthRequest, res) => {
  const { firstName, lastName, middleName, login, subjects, classIds } = req.body;
  const schoolId = req.user!.schoolId!;
  const tempPassword = 'teacher123';
  const passwordHash = await hashPassword(tempPassword);

  const year = new Date().getFullYear();
  const count = await prisma.teacher.count();
  const teacherId = `TC-${year}-${String(count + 1).padStart(4, '0')}`;

  const user = await prisma.user.create({
    data: {
      login: login || teacherId.toLowerCase(),
      passwordHash,
      firstName,
      lastName,
      middleName,
      role: 'teacher',
      schoolId,
      mustChangePassword: true,
      teacher: {
        create: { teacherId },
      },
    },
    include: { teacher: true },
  });

  if (subjects?.length && user.teacher) {
    for (const sid of subjects) {
      await prisma.teacherSubject.create({
        data: { teacherId: user.teacher.id, subjectId: sid },
      });
    }
  }

  await prisma.auditLog.create({
    data: {
      userId: req.user!.id,
      action: 'create_teacher',
      entity: 'user',
      entityId: user.id,
      metadata: { teacherId },
    },
  });

  res.status(201).json({
    user: {
      id: user.id,
      login: user.login,
      firstName,
      lastName,
      teacherId,
      tempPassword,
    },
  });
});

router.patch('/teachers/:id/block', async (req: AuthRequest, res) => {
  const teacher = await prisma.teacher.findUnique({
    where: { id: req.params.id },
    include: { user: true },
  });
  if (!teacher || teacher.user.schoolId !== req.user!.schoolId) {
    return res.status(404).json({ error: 'Not found' });
  }
  await prisma.user.update({
    where: { id: teacher.userId },
    data: { isActive: false },
  });
  res.json({ success: true });
});

router.get('/classes', async (req: AuthRequest, res) => {
  const list = await prisma.class.findMany({
    where: { schoolId: req.user!.schoolId || undefined },
    include: {
      students: { include: { user: true } },
      _count: { select: { students: true } },
    },
  });
  res.json(list);
});

router.post('/classes', async (req: AuthRequest, res) => {
  const { name, gradeLevel } = req.body;
  const code = `${name.replace(/[^A-Za-z0-9]/g, '').toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const cls = await prisma.class.create({
    data: {
      name,
      classCode: code,
      schoolId: req.user!.schoolId!,
      gradeLevel,
    },
  });
  res.status(201).json(cls);
});

router.post('/students', async (req: AuthRequest, res) => {
  const { firstName, lastName, middleName, classId, password } = req.body;
  const schoolId = req.user!.schoolId!;
  const year = new Date().getFullYear();
  const count = await prisma.student.count();
  const studentId = `ST-${year}-${String(count + 1).padStart(5, '0')}`;
  const passwordHash = await hashPassword(password || 'student123');

  const user = await prisma.user.create({
    data: {
      login: studentId.toLowerCase(),
      passwordHash,
      firstName,
      lastName,
      middleName,
      role: 'student',
      schoolId,
      student: {
        create: { studentId, classId },
      },
    },
    include: { student: true },
  });
  res.status(201).json(user);
});

router.post('/schedule', async (req: AuthRequest, res) => {
  const { classId, slots } = req.body; // slots: [{ subjectId, dayOfWeek, startTime, endTime, room }]
  // Clear existing for class
  await prisma.scheduleSlot.deleteMany({ where: { classId } });
  const created = await Promise.all(
    (slots || []).map((s: any) =>
      prisma.scheduleSlot.create({
        data: {
          classId,
          subjectId: s.subjectId,
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
          room: s.room,
        },
      })
    )
  );
  res.json(created);
});

router.get('/subjects', async (req: AuthRequest, res) => {
  const list = await prisma.subject.findMany({
    where: { schoolId: req.user!.schoolId || undefined },
  });
  res.json(list);
});

router.post('/subjects', async (req: AuthRequest, res) => {
  const { name, color } = req.body;
  const sub = await prisma.subject.create({
    data: { name, color, schoolId: req.user!.schoolId! },
  });
  res.status(201).json(sub);
});

router.post('/announcements', async (req: AuthRequest, res) => {
  const { title, body, classId, isImportant } = req.body;
  const ann = await prisma.announcement.create({
    data: {
      schoolId: classId ? undefined : req.user!.schoolId,
      classId,
      authorId: req.user!.id,
      title,
      body,
      isImportant: !!isImportant,
    },
  });
  res.status(201).json(ann);
});

router.get('/announcements', async (req: AuthRequest, res) => {
  const list = await prisma.announcement.findMany({
    where: {
      OR: [
        { schoolId: req.user!.schoolId || undefined },
        { class: { schoolId: req.user!.schoolId || undefined } },
      ],
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json(list);
});

export default router;
