import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { prisma } from './utils/prisma.js';
import authRoutes from './routes/auth.js';
import studentRoutes from './routes/student.js';
import teacherRoutes from './routes/teacher.js';
import directorRoutes from './routes/director.js';
import adminRoutes from './routes/admin.js';
import commonRoutes from './routes/common.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.use(
  '/api/',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const users = await prisma.user.count().catch(() => -1);
    res.json({ status: 'ok', database: 'connected', users });
  } catch (e: any) {
    res.status(503).json({ status: 'error', database: 'disconnected', error: String(e?.message || e) });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/director', directorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', commonRoutes);

const possibleFrontendPaths = [
  path.join(__dirname, '../../frontend/dist'),
  path.join(__dirname, '../frontend/dist'),
  path.join(process.cwd(), '../frontend/dist'),
  path.join(process.cwd(), 'frontend/dist'),
  '/app/frontend/dist',
];

let frontendDist = '';
for (const p of possibleFrontendPaths) {
  if (fs.existsSync(path.join(p, 'index.html'))) {
    frontendDist = p;
    break;
  }
}

if (frontendDist) {
  console.log('Serving frontend from:', frontendDist);
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path === '/health') return next();
    res.sendFile(path.join(frontendDist, 'index.html'), (err) => {
      if (err) next();
    });
  });
} else {
  console.warn('Frontend dist not found — API only mode');
}

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

async function ensureSchemaAndUsers() {
  const { hashPassword } = await import('./utils/password.js');

  // Ensure school
  let school = await prisma.school.findFirst();
  if (!school) {
    school = await prisma.school.create({
      data: { name: 'School Time School', address: '' },
    });
    console.log('Created default school');
  }

  const adminLogin = 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'Admin123!';
  let admin = await prisma.user.findUnique({ where: { login: adminLogin } });
  if (!admin) {
    const hash = await hashPassword(adminPass);
    admin = await prisma.user.create({
      data: {
        login: adminLogin,
        email: process.env.ADMIN_EMAIL || 'admin@schooltime.app',
        passwordHash: hash,
        firstName: 'System',
        lastName: 'Admin',
        role: 'admin',
        mustChangePassword: false,
      },
    });
    console.log('Created admin /', adminPass);
  }

  const directorLogin = 'director';
  const directorPass = process.env.DIRECTOR_PASSWORD || 'Director123!';
  let directorUser = await prisma.user.findUnique({ where: { login: directorLogin } });
  if (!directorUser) {
    const hash = await hashPassword(directorPass);
    directorUser = await prisma.user.create({
      data: {
        login: directorLogin,
        email: process.env.DIRECTOR_EMAIL || 'director@schooltime.app',
        passwordHash: hash,
        firstName: 'School',
        lastName: 'Director',
        role: 'director',
        schoolId: school.id,
        mustChangePassword: false,
        director: { create: { schoolId: school.id } },
      },
    });
    console.log('Created director /', directorPass);
  }
}

async function bootstrap() {
  // Wait for DB
  for (let i = 0; i < 10; i++) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log('Database reachable');
      break;
    } catch (e) {
      console.warn(`DB not ready, retry ${i + 1}/10...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  try {
    await ensureSchemaAndUsers();
  } catch (e) {
    console.error('Bootstrap error (tables may be missing — run prisma db push):', e);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`School Time listening on 0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((e) => {
  console.error(e);
  process.exit(1);
});
