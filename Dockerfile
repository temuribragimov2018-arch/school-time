# syntax=docker/dockerfile:1
FROM node:20-alpine AS base
RUN apk add --no-cache openssl libc6-compat
WORKDIR /app

FROM base AS backend-build
COPY backend/package.json ./backend/
WORKDIR /app/backend
RUN npm install
COPY backend/ ./
RUN npx prisma generate
RUN npm run build

FROM base AS frontend-build
COPY frontend/package.json ./frontend/
WORKDIR /app/frontend
RUN npm install
COPY frontend/ ./
RUN npm run build

FROM node:20-alpine AS production
RUN apk add --no-cache openssl libc6-compat
ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app

COPY --from=backend-build /app/backend/package.json ./backend/
COPY --from=backend-build /app/backend/node_modules ./backend/node_modules
COPY --from=backend-build /app/backend/dist ./backend/dist
COPY --from=backend-build /app/backend/prisma ./backend/prisma
COPY --from=frontend-build /app/frontend/dist ./frontend/dist

WORKDIR /app/backend
EXPOSE 3000

# Apply schema, then start. Log push output so Railway shows it.
CMD ["sh", "-c", "echo 'Running prisma db push...' && npx prisma db push --skip-generate --accept-data-loss && echo 'Schema OK' && node dist/index.js"]
