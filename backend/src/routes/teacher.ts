import { Router } from 'express';
import { authenticate, requireRoles, AuthRequest } from '../middleware/auth.js';
import { prisma } from '../utils/prisma.js';

const router = Router();
router.use(authenticate, requireRoles('teacher'));

router.get('/dashboard', async (req: AuthRequest, res) => {
  const teacher = await prisma.teacher.findUnique({
    where: { userId: req.user!.id },
    include: { user: true, teacherSubjects: { include: { subject: true } } },
  });
  if (!teacher) return res.status(404).json({ error: 'Teacher not found' });

  const pending = await prisma.homeworkSubmission.count({
    where: {
      status: 'pending',
      homework: { teacherId: teacher.id },
    },
  });

  const recentHomeworks = await prisma.homework.findMany({
    where: { teacherId: teacher.id },
    include: { subject: true, class: true, submissions: true },
    orderBy: { createdAt: 'desc' },
    take: 5,
  });

  res.json({
    teacher: {
      id: teacher.id,
      teacherId: teacher.teacherId,
      firstName: teacher.user.firstName,
      lastName: teacher.user.lastName,
      subjects: teacher.teacherSubjects.map((ts) => ts.subject),
    },
    pendingReviews: pending,
    recentHomeworks,
  });
});

router.get('/classes', async (req: AuthRequest, res) => {
  const teacher = await prisma.teacher.findUnique({ where: { userId: req.user!.id } });
  if (!teacher) return res.status(404).json({ error: 'Not found' });

  const ts = await prisma.teacherSubject.findMany({
    where: { teacherId: teacher.id },
    include: { subject: true },
  });
  // Get classes that have schedule with these subjects or via teacherSubjects
  const classes = await prisma.class.findMany({
    where: { schoolId: req.user!.schoolId || undefined, isArchived: false },
    include: { students: { include: { user: true } } },
  });
  res.json({ subjects: ts, classes });
});

router.post('/homework', async (req: AuthRequest, res) => {
  const teacher = await prisma.teacher.findUnique({ where: { userId: req.user!.id } });
  if (!teacher) return res.status(404).json({ error: 'Not found' });

  const { subjectId, classId, title, description, deadline, attachments } = req.body;
  const hw = await prisma.homework.create({
    data: {
      subjectId,
      classId,
      teacherId: teacher.id,
      title,
      description,
      deadline: new Date(deadline),
      attachments,
    },
    include: { subject: true, class: true },
  });

  // Notify students
  const students = await prisma.student.findMany({ where: { classId } });
  for (const s of students) {
    await prisma.notification.create({
      data: {
        userId: s.userId,
        type: 'homework',
        title: 'Новое домашнее задание',
        body: `${hw.title} — ${hw.subject.name}`,
        link: `/homework/${hw.id}`,
      },
    });
  }

  res.status(201).json(hw);
});

router.get('/homework', async (req: AuthRequest, res) => {
  const teacher = await prisma.teacher.findUnique({ where: { userId: req.user!.id } });
  if (!teacher) return res.status(404).json({ error: 'Not found' });

  const list = await prisma.homework.findMany({
    where: { teacherId: teacher.id },
    include: {
      subject: true,
      class: true,
      submissions: { include: { user: true } },
    },
    orderBy: { deadline: 'desc' },
  });
  res.json(list);
});

router.post('/grades', async (req: AuthRequest, res) => {
  const teacher = await prisma.teacher.findUnique({ where: { userId: req.user!.id } });
  if (!teacher) return res.status(404).json({ error: 'Not found' });

  const { studentId, subjectId, value, workType, comment, date } = req.body;
  if (value < 1 || value > 5) return res.status(400).json({ error: 'Grade must be 1-5' });

  const grade = await prisma.grade.create({
    data: {
      studentId,
      subjectId,
      teacherId: teacher.id,
      value,
      workType,
      comment,
      date: date ? new Date(date) : new Date(),
    },
    include: { subject: true },
  });

  const student = await prisma.student.findUnique({ where: { id: studentId } });
  if (student) {
    await prisma.notification.create({
      data: {
        userId: student.userId,
        type: 'grade',
        title: 'Новая оценка',
        body: `${value} по предмету ${grade.subject.name}`,
        link: '/grades',
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: req.user!.id,
      action: 'create_grade',
      entity: 'grade',
      entityId: grade.id,
      metadata: { value, studentId, subjectId },
    },
  });

  res.status(201).json(grade);
});

router.post('/attendance', async (req: AuthRequest, res) => {
  const teacher = await prisma.teacher.findUnique({ where: { userId: req.user!.id } });
  if (!teacher) return res.status(404).json({ error: 'Not found' });

  const { records } = req.body; // [{ studentId, status, date, comment, lessonId }]
  const results = [];
  for (const r of records || []) {
    const date = new Date(r.date);
    const existing = await prisma.attendance.findFirst({
      where: {
        studentId: r.studentId,
        date,
        lessonId: r.lessonId || null,
      },
    });
    let att;
    if (existing) {
      att = await prisma.attendance.update({
        where: { id: existing.id },
        data: { status: r.status, comment: r.comment, teacherId: teacher.id },
      });
    } else {
      att = await prisma.attendance.create({
        data: {
          studentId: r.studentId,
          teacherId: teacher.id,
          date,
          status: r.status,
          comment: r.comment,
          lessonId: r.lessonId || null,
        },
      });
    }
    results.push(att);
  }
  res.json(results);
});

router.post('/materials', async (req: AuthRequest, res) => {
  const teacher = await prisma.teacher.findUnique({ where: { userId: req.user!.id } });
  if (!teacher) return res.status(404).json({ error: 'Not found' });

  const { subjectId, title, description, type, url, content, classId } = req.body;
  const mat = await prisma.lessonMaterial.create({
    data: {
      subjectId,
      teacherId: teacher.id,
      title,
      description,
      type,
      url,
      content,
      classId,
    },
  });
  res.status(201).json(mat);
});

router.get('/materials', async (req: AuthRequest, res) => {
  const teacher = await prisma.teacher.findUnique({ where: { userId: req.user!.id } });
  if (!teacher) return res.status(404).json({ error: 'Not found' });

  const list = await prisma.lessonMaterial.findMany({
    where: { teacherId: teacher.id },
    include: { subject: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(list);
});

export default router;
