# Backend API — контейнер разработки.
# Сборка ведётся из корня репозитория (context: .), чтобы общий пакет
# @poputki/shared из shared/ мог быть собран и подключён.
FROM node:20-alpine

WORKDIR /app

# --- shared: ставим зависимости и собираем, чтобы @poputki/shared (dist/) resolve'ился ---
COPY shared/package.json shared/package-lock.json ./shared/
RUN cd shared && npm ci
COPY shared ./shared
RUN cd shared && npm run build

# --- backend: зависимости ---
COPY backend/package.json backend/package-lock.json ./backend/
RUN cd backend && npm ci

# --- backend: исходник ---
COPY backend ./backend

# --- backend: @poputki/shared + Prisma Client + TypeScript-сборка ---
# @poputki/shared подключён через "file:../shared". npm создаёт симлинк, но
# TypeScript (moduleResolution: NodeNext) не резолвит exports такого пакета
# корректно через симлинк. Явно подкладываем собранный shared как реальную
# директорию (с package.json, dist/ типами и собственным node_modules/zod),
# чтобы импорт @poputki/shared резолвился детерминированно.
RUN cd backend && rm -rf node_modules/@poputki/shared && cp -r /app/shared node_modules/@poputki/shared && npx prisma generate && npx tsc -p tsconfig.json

EXPOSE 3001

# При запуске применяем миграции и поднимаем dev-сервер с hot-reload.
CMD ["sh", "-c", "cd backend && npx prisma migrate deploy && npx tsx watch src/server.ts"]
