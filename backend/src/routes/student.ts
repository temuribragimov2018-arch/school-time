import { Router } from 'express';
import { authenticate, requireRoles, AuthRequest } from '../middleware/auth.js';
import { prisma } from '../utils/prisma.js';

const router = Router();
router.use(authenticate, requireRoles('student'));

router.get('/dashboard', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const student = await prisma.student.findUnique({
    where: { userId },
    include: { class: true, user: true },
  });
  if (!student) return res.status(404).json({ error: 'Student not found' });

  const today = new Date();
  const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay();

  const schedule = student.classId
    ? await prisma.scheduleSlot.findMany({
        where: { classId: student.classId, dayOfWeek },
        include: { subject: true },
        orderBy: { startTime: 'asc' },
      })
    : [];

  const now = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`;
  let currentLesson = null;
  let nextLesson = null;
  for (const slot of schedule) {
    if (slot.startTime <= now && slot.endTime > now) currentLesson = slot;
    else if (slot.startTime > now && !nextLesson) nextLesson = slot;
  }

  const homeworks = student.classId
    ? await prisma.homework.findMany({
        where: { classId: student.classId, deadline: { gte: new Date(Date.now() - 7 * 86400000) } },
        include: { subject: true, submissions: { where: { userId } } },
        orderBy: { deadline: 'asc' },
        take: 10,
      })
    : [];

  const recentGrades = await prisma.grade.findMany({
    where: { studentId: student.id },
    include: { subject: true },
    orderBy: { date: 'desc' },
    take: 5,
  });

  const notifications = await prisma.notification.findMany({
    where: { userId, isRead: false },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  const avg = await prisma.grade.aggregate({
    where: { studentId: student.id },
    _avg: { value: true },
    _count: true,
  });

  res.json({
    student: {
      id: student.id,
      studentId: student.studentId,
      firstName: student.user.firstName,
      lastName: student.user.lastName,
      className: student.class?.name,
    },
    today: {
      date: today.toISOString().slice(0, 10),
      currentLesson,
      nextLesson,
      schedule,
    },
    homeworks,
    recentGrades,
    notifications,
    stats: {
      averageGrade: avg._avg.value ? Number(avg._avg.value.toFixed(2)) : null,
      gradesCount: avg._count,
    },
  });
});

router.get('/schedule', async (req: AuthRequest, res) => {
  const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
  if (!student?.classId) return res.json([]);

  const slots = await prisma.scheduleSlot.findMany({
    where: { classId: student.classId },
    include: { subject: true },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
  });
  res.json(slots);
});

router.get('/grades', async (req: AuthRequest, res) => {
  const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
  if (!student) return res.status(404).json({ error: 'Not found' });

  const grades = await prisma.grade.findMany({
    where: { studentId: student.id },
    include: { subject: true, teacher: { include: { user: true } } },
    orderBy: { date: 'desc' },
  });

  const bySubject: Record<string, { subject: string; grades: typeof grades; avg: number }> = {};
  for (const g of grades) {
    const key = g.subjectId;
    if (!bySubject[key]) {
      bySubject[key] = { subject: g.subject.name, grades: [], avg: 0 };
    }
    bySubject[key].grades.push(g);
  }
  for (const key of Object.keys(bySubject)) {
    const list = bySubject[key].grades;
    bySubject[key].avg = list.reduce((s, g) => s + g.value, 0) / list.length;
  }

  res.json({ grades, bySubject: Object.values(bySubject) });
});

router.get('/homework', async (req: AuthRequest, res) => {
  const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
  if (!student?.classId) return res.json([]);

  const list = await prisma.homework.findMany({
    where: { classId: student.classId },
    include: {
      subject: true,
      teacher: { include: { user: true } },
      submissions: { where: { userId: req.user!.id } },
    },
    orderBy: { deadline: 'asc' },
  });
  res.json(list);
});

router.post('/homework/:id/submit', async (req: AuthRequest, res) => {
  const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
  if (!student) return res.status(404).json({ error: 'Not found' });

  const homework = await prisma.homework.findUnique({ where: { id: req.params.id } });
  if (!homework || homework.classId !== student.classId) {
    return res.status(404).json({ error: 'Homework not found' });
  }

  const { content, attachments } = req.body;
  const isOverdue = new Date() > homework.deadline;

  const submission = await prisma.homeworkSubmission.upsert({
    where: {
      homeworkId_userId: { homeworkId: homework.id, userId: req.user!.id },
    },
    create: {
      homeworkId: homework.id,
      userId: req.user!.id,
      content,
      attachments,
      status: isOverdue ? 'overdue' : 'pending',
      submittedAt: new Date(),
    },
    update: {
      content,
      attachments,
      status: isOverdue ? 'overdue' : 'pending',
      submittedAt: new Date(),
    },
  });

  res.json(submission);
});

router.get('/notebooks', async (req: AuthRequest, res) => {
  const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
  if (!student) return res.status(404).json({ error: 'Not found' });

  const notebooks = await prisma.notebook.findMany({
    where: { studentId: student.id },
    include: { subject: true, entries: { orderBy: { updatedAt: 'desc' }, take: 3 } },
  });
  res.json(notebooks);
});

router.post('/notebooks', async (req: AuthRequest, res) => {
  const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
  if (!student) return res.status(404).json({ error: 'Not found' });

  const { subjectId, title } = req.body;
  const notebook = await prisma.notebook.create({
    data: { studentId: student.id, subjectId, title },
    include: { subject: true },
  });
  res.status(201).json(notebook);
});

router.get('/notebooks/:id/entries', async (req: AuthRequest, res) => {
  const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
  if (!student) return res.status(404).json({ error: 'Not found' });

  const notebook = await prisma.notebook.findFirst({
    where: { id: req.params.id, studentId: student.id },
  });
  if (!notebook) return res.status(404).json({ error: 'Not found' });

  const entries = await prisma.notebookEntry.findMany({
    where: { notebookId: notebook.id },
    orderBy: { date: 'desc' },
  });
  res.json(entries);
});

router.post('/notebooks/:id/entries', async (req: AuthRequest, res) => {
  const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
  if (!student) return res.status(404).json({ error: 'Not found' });

  const notebook = await prisma.notebook.findFirst({
    where: { id: req.params.id, studentId: student.id },
  });
  if (!notebook) return res.status(404).json({ error: 'Not found' });

  const { title, content, topic } = req.body;
  const entry = await prisma.notebookEntry.create({
    data: {
      notebookId: notebook.id,
      userId: req.user!.id,
      title,
      content,
      topic,
    },
  });
  res.status(201).json(entry);
});

router.put('/notebooks/entries/:entryId', async (req: AuthRequest, res) => {
  const entry = await prisma.notebookEntry.findUnique({
    where: { id: req.params.entryId },
    include: { notebook: true },
  });
  if (!entry || entry.userId !== req.user!.id) {
    return res.status(404).json({ error: 'Not found' });
  }

  const { title, content, topic } = req.body;
  const updated = await prisma.notebookEntry.update({
    where: { id: entry.id },
    data: { title, content, topic },
  });

  await prisma.notebookEntryHistory.create({
    data: {
      entryId: entry.id,
      userId: req.user!.id,
      changes: { title, content, topic, previous: { title: entry.title, content: entry.content } },
    },
  });

  res.json(updated);
});

router.get('/attendance', async (req: AuthRequest, res) => {
  const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
  if (!student) return res.status(404).json({ error: 'Not found' });

  const records = await prisma.attendance.findMany({
    where: { studentId: student.id },
    orderBy: { date: 'desc' },
    take: 50,
  });
  res.json(records);
});

router.get('/notes', async (req: AuthRequest, res) => {
  const notes = await prisma.note.findMany({
    where: { userId: req.user!.id },
    orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
  });
  res.json(notes);
});

router.post('/notes', async (req: AuthRequest, res) => {
  const { title, content } = req.body;
  const note = await prisma.note.create({
    data: { userId: req.user!.id, title, content },
  });
  res.status(201).json(note);
});

router.put('/notes/:id', async (req: AuthRequest, res) => {
  const note = await prisma.note.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
  });
  if (!note) return res.status(404).json({ error: 'Not found' });
  const updated = await prisma.note.update({
    where: { id: note.id },
    data: req.body,
  });
  res.json(updated);
});

router.delete('/notes/:id', async (req: AuthRequest, res) => {
  const note = await prisma.note.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
  });
  if (!note) return res.status(404).json({ error: 'Not found' });
  await prisma.note.delete({ where: { id: note.id } });
  res.json({ success: true });
});

export default router;
