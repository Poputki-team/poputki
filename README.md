# Стек проекта

Документ фиксирует технологический стек сервиса попутчиков.
Любое изменение стека — через PR с обсуждением в команде.

## Кратко

| Слой | Выбор |
|---|---|
| Frontend | React + Vite + TypeScript |
| Роутинг | React Router |
| Стейт/данные | TanStack Query (серверные данные) + локальный стейт React |
| Backend | Node.js + Express + TypeScript |
| БД | PostgreSQL |
| ORM | Prisma |
| Валидация | Zod (общая для фронта и бэка) |
| Окружение | Docker + Dev Containers (VS Code) |
| Репозиторий | Монорепо (frontend / backend / shared / docs) |
| CI | GitHub Actions (линт + тесты + сборка) |
| Хостинг (позже) | Vercel |

## Frontend

### React + Vite + TypeScript
- **Почему:** команда неопытная, нужно разработать быстро и качественно.
  Next.js добавляет Server Components, SSR/SSG/ISR и границу `'use client'` — это лишняя
  когнитивная нагрузка на старте. Нам нужно быстро получить работающий продукт.
- **Почему Vite:** стандартный способ поднять React-проект, быстрый dev-сервер, минимум конфигурации.
- **Почему TypeScript:** общие типы между фронтом и бэком (см. `shared/`), меньше багов
  на стыке API.

### React Router
Стандартный роутинг для SPA.

### TanStack Query
Для запросов к API (объявления, поиск, бронирования). Даёт кеширование, состояния
загрузки/ошибки.

## Backend

### Node.js + Express + TypeScript
- **Почему Express:** самый низкий порог входа, максимум материалов, не навязывает
  архитектуру. Команда может начать писать бизнес-логику сразу.
  
### Обязательные библиотеки
- `zod` — валидация входных данных (объявления, бронирования, авторизация).
- `helmet` — заголовки безопасности.
- `cors` — настройка CORS для фронтенда.
- `express-rate-limit` — базовая защита от спама.

> Express по умолчанию ничего не делает за нас: валидация, безопасность и лимиты —
> обязательны, а не «потом».

## База данных

### PostgreSQL
- Реляционная модель хорошо ложится на сущности: User, Ride, Booking, Review.

## Общие типы (shared/)

Папка `shared/` — место для TypeScript-типов и Zod-схем, которые используют и фронт, и бэк
(например, `Ride`, `Booking`, схема создания объявления).
Заводим по мере необходимости, не заранее.

## Окружение разработки

### Docker + Dev Containers
- Один `.devcontainer/devcontainer.json` + `docker-compose.yml` в корне.
- `docker compose up` поднимает Postgres + backend + frontend.
- Новый участник клонирует репо, открывает в VS Code → «Reopen in Container» → работает.
- у всех одинаковое окружение независимо от ОС.


## Авторизация

Базовая авторизация — VK ID (OAuth 2.1 + PKCE), профиль сохраняется в PostgreSQL,
сессия — JWT в httpOnly-cookie.

- Подробная инструкция: [`docs/AUTH_VK.md`](docs/AUTH_VK.md)

## Быстрый старт

Нужны Node.js 20+ и Docker (для PostgreSQL).

```bash
# 1. База данных (порт 5433)
docker compose up -d db

# 2. Бэкенд
cd backend
cp .env.example .env      # заполнить VK_CLIENT_ID и JWT_SECRET
npm install
npx prisma migrate dev
npm run dev               # http://localhost:3001

# 3. Фронтенд (в отдельном терминале)
cd frontend
npm install
npm run dev               # http://localhost:5173 — без VK-входа
# или для реального входа через VK ID:
npm run dev:vk            # http://localhost, порт 80
```

> VK ID пускает `http://localhost` только на 80-м порту. Поэтому для входа
> через VK фронт запускается командой `npm run dev:vk`, а в `backend/.env`
> должно быть `FRONTEND_URL=http://localhost`. Подробнее — [`docs/AUTH_VK.md`](docs/AUTH_VK.md).

Проверка API: `curl http://localhost:3001/api/health` → `{"ok":true}`.
Проверка записи в БД: `cd backend && npm test` или `npm run demo:auth`.

## Docker (весь стек)

Поднять базу, бэкенд и фронтенд одной командой:

```bash
# 1. Переменные окружения
cp .env.example .env      # укажите VK_CLIENT_ID (обязателен для бэкенда)

# 2. Вся инфраструктура
docker compose up -d

# db      → http://localhost:5433 (PostgreSQL)
# backend → http://localhost:3001 (API)
# frontend→ http://localhost:80    (Vite dev server, /api проксируется на backend)
#                                         VK ID требует именно 80-й порт

docker compose logs -f backend   # посмотреть логи бэкенда
docker compose down              # остановить
```

Бэкенд применяет миграции Prisma при старте (`prisma migrate deploy`) и запускается
в режиме `tsx watch` (hot-reload). Фронтенд проксирует `/api` на бэкенд через
`VITE_API_PROXY_TARGET=http://backend:3001`.

> VK ID пускает `http://localhost` только на 80-м порту. В Docker фронтенд
> В Docker фронтенд работает на хост-порту 80, поэтому вход через VK ID в
> контейнере работает из коробки (бэкенд использует `FRONTEND_URL=http://localhost` и
> `VK_REDIRECT_URI=http://localhost/api/auth/vk/callback`).
> Подробнее — [`docs/AUTH_VK.md`](docs/AUTH_VK.md).

Внимание: в Dev Container используется `.devcontainer/docker-compose.yml`.
Эти два файла нельзя поднимать одновременно (конфликт сервиса PostgreSQL).

## Тесты

| Инструмент | Зачем |
|---|---|
| Vitest | Запускает тесты, использует тот же `vite.config`, что и фронт |
| React Testing Library | «Кликает» и «ищет текст» как пользователь, а не по внутренностям |
| jsdom | Эмулирует браузер в Node |
| MSW | Перехватывает `fetch` к нашему API и возвращает фейковые данные |

## Репозиторий и процесс

### Монорепо
```
poputki/
├── .devcontainer/
├── docker-compose.yml
├── docs/          # STACK.md, схема БД, решения (ADR)
├── frontend/
├── backend/
├── shared/        # общие типы и Zod-схемы
└── AGENTS.md        # Единый источник правды для агентов
```
- Если позже понадобится — вынесем `backend/` в отдельный репозиторий.

### Git-процесс
- Ветка `main` защищена: только через PR + минимум один approve.
- Ветки: `feat/...`, `fix/...`, `chore/...`.

### CI (GitHub Actions)
На каждый PR: линт + сборка + тесты (когда появятся). Позже — деплой.
