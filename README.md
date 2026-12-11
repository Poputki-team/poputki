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

Для запуска всего стека в Docker нужны Docker Engine 24+ и Docker Compose v2.

```bash
# Создать .env с параметрами VK
cat > .env <<'EOF'
VK_CLIENT_ID=your_vk_client_id
VK_REDIRECT_URI=http://localhost:8080/api/auth/vk/callback
EOF

# Собрать и запустить PostgreSQL, миграции, API и frontend
docker compose up -d --build

# Открыть приложение
open http://localhost:8080
```

Compose автоматически ждёт готовности PostgreSQL, применяет Prisma migrations
и запускает backend только после успешных миграций. Nginx проксирует `/api`
во внутренний backend.

Полезные команды:

```bash
docker compose ps
docker compose logs -f backend
docker compose down
```

Для Node.js-разработки можно запускать только БД: `docker compose up -d db`.

Проверка API и frontend:

```bash
curl http://localhost:8080/api/health
curl http://localhost:8080/healthz
```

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
