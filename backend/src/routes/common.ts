import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { prisma } from '../utils/prisma.js';

const router = Router();

router.get('/notifications', authenticate, async (req: AuthRequest, res) => {
  const list = await prisma.notification.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json(list);
});

router.post('/notifications/read', authenticate, async (req: AuthRequest, res) => {
  const { ids } = req.body;
  await prisma.notification.updateMany({
    where: { userId: req.user!.id, id: { in: ids || [] } },
    data: { isRead: true },
  });
  res.json({ success: true });
});

router.get('/announcements', authenticate, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    include: { student: true },
  });
  const list = await prisma.announcement.findMany({
    where: {
      OR: [
        { schoolId: user?.schoolId || undefined },
        ...(user?.student?.classId ? [{ classId: user.student.classId }] : []),
      ],
    },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });
  res.json(list);
});

router.get('/messages', authenticate, async (req: AuthRequest, res) => {
  const list = await prisma.message.findMany({
    where: {
      OR: [{ senderId: req.user!.id }, { receiverId: req.user!.id }],
    },
    include: {
      sender: { select: { firstName: true, lastName: true, role: true } },
      receiver: { select: { firstName: true, lastName: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json(list);
});

router.post('/messages', authenticate, async (req: AuthRequest, res) => {
  const { receiverId, classId, subject, body } = req.body;
  const msg = await prisma.message.create({
    data: {
      senderId: req.user!.id,
      receiverId,
      classId,
      subject,
      body,
    },
  });
  if (receiverId) {
    await prisma.notification.create({
      data: {
        userId: receiverId,
        type: 'message',
        title: 'Новое сообщение',
        body: subject || body?.slice(0, 80),
        link: '/messages',
      },
    });
  }
  res.status(201).json(msg);
});

router.get('/search', authenticate, async (req: AuthRequest, res) => {
  const q = String(req.query.q || '').trim();
  if (!q || q.length < 2) return res.json({ results: [] });

  const role = req.user!.role;
  const results: any[] = [];

  // Homework search (scoped)
  if (role === 'student') {
    const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
    if (student?.classId) {
      const hws = await prisma.homework.findMany({
        where: {
          classId: student.classId,
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 10,
        include: { subject: true },
      });
      results.push(...hws.map((h) => ({ type: 'homework', id: h.id, title: h.title, meta: h.subject.name })));
    }
  }

  // Announcements
  const anns = await prisma.announcement.findMany({
    where: {
      schoolId: req.user!.schoolId || undefined,
      OR: [
        { title: { contains: q, mode: 'insensitive' } },
        { body: { contains: q, mode: 'insensitive' } },
      ],
    },
    take: 10,
  });
  results.push(...anns.map((a) => ({ type: 'announcement', id: a.id, title: a.title })));

  res.json({ results });
});

export default router;
