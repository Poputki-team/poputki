# Фронтенд — контейнер разработки (Vite dev server).
# Сборка ведётся из корня репозитория (context: .), чтобы общий пакет
# @poputki/shared из shared/ мог быть собран и подключён.
FROM node:20-alpine

WORKDIR /app

# --- shared: собираем, чтобы @poputki/shared resolve'ился ---
COPY shared/package.json shared/package-lock.json ./shared/
RUN cd shared && npm ci
COPY shared ./shared
RUN cd shared && npm run build

# --- frontend: зависимости ---
COPY frontend/package.json frontend/package-lock.json ./frontend/
RUN cd frontend && npm ci

# --- frontend: исходник ---
COPY frontend ./frontend

EXPOSE 5173

# Vite настроен на host 0.0.0.0 (vite.config.ts), поэтому доступен по проброшенному порту.
CMD ["sh", "-c", "cd frontend && npm run dev"]
