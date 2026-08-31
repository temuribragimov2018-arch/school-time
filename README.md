# School Time

**Школа. Полностью онлайн.**

Учись. Работай. Управляй. Всё в одном месте.

## Stack

- Frontend: React + TypeScript + Tailwind + Vite + PWA
- Backend: Node.js + Express + Prisma + PostgreSQL
- Auth: JWT + bcrypt + RBAC
- Deploy: Railway (Dockerfile)

## Local

```bash
# Backend
cd backend
cp ../.env.example .env   # set DATABASE_URL, JWT_SECRET
npm install
npx prisma db push
npm run seed
npm run dev

# Frontend
cd frontend
npm install
npm run dev
```

### Demo logins

| Login | Password | Role |
|-------|----------|------|
| admin | Admin123! | Admin |
| director | Director123! | Director |
| teacher1 | teacher123 | Teacher |
| student1 | student123 | Student |

## Railway

1. Push this repo to GitHub (root must contain Dockerfile, backend/, frontend/)
2. New project → Deploy from GitHub
3. Add PostgreSQL plugin
4. Variables:

```
JWT_SECRET=<long-random-string>
NODE_ENV=production
ADMIN_EMAIL=admin@schooltime.app
ADMIN_PASSWORD=Admin123!
DIRECTOR_EMAIL=director@schooltime.app
DIRECTOR_PASSWORD=Director123!
```

DATABASE_URL is auto-injected from PostgreSQL.

5. Settings → Builder = Dockerfile (or leave default; railway.toml forces it)
6. Deploy

Health: GET /health → {"status":"ok"}

## Roles

student | teacher | director | admin
