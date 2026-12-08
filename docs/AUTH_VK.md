# Авторизация через VK ID

Базовая авторизация: OAuth 2.1 + PKCE, серверный обмен кода на токены, сессия
в httpOnly-cookie (токен хранится в БД в виде SHA-256), профиль пользователя
сохраняется в PostgreSQL.

> Старый `oauth.vk.com` Authorization Code Flow отключён VK 25 июня 2024 года.
> Используется актуальный VK ID: `https://id.vk.ru`.

## Как устроено

```
Браузер                Backend (Express)                    VK ID
  |  GET /api/auth/vk/start  |                                |
  |------------------------->| генерирует state + PKCE        |
  |  302 на id.vk.ru/authorize                                |
  |<-------------------------|                                |
  |  логин и подтверждение доступов ------------------------->|
  |  302 /api/auth/vk/callback?code&state&device_id           |
  |<----------------------------------------------------------|
  |------------------------->| POST /oauth2/auth (code+verifier)
  |                          |------------------------------->|
  |                          | access_token                  |
  |                          |<-------------------------------|
  |                          | POST /oauth2/user_info        |
  |                          |------------------------------->|
  |                          | upsert в users                |
  |  302 на фронт + Set-Cookie: session (JWT)                 |
  |<-------------------------|                                |
```

Эндпоинты:

| Метод | Путь | Что делает |
|---|---|---|
| GET | `/api/auth/vk/start` | создаёт PKCE и state, кладёт их в httpOnly-cookie, редиректит в VK ID |
| GET | `/api/auth/vk/callback` | проверяет state, меняет code на токены, сохраняет/обновляет юзера, выдаёт сессию |
| GET | `/api/auth/me` | возвращает текущего пользователя из БД |
| POST | `/api/auth/logout` | удаляет cookie сессии |

Безопасность:

- PKCE обязателен (`S256`), `code_verifier` живёт только в httpOnly-cookie
  (`VK_STATE_TTL_SECONDS`, по умолчанию 5 минут);
- `state` сверяется constant-time сравнением;
- access/refresh-токены VK **не сохраняются** в БД — только профиль;
- сессия — случайный токен в httpOnly + SameSite=Lax cookie на
  `SESSION_TTL_DAYS` (по умолчанию 30 дней), в БД хранится только его SHA-256;
- `helmet`, CORS только на `CORS_ORIGIN`, rate-limit включён глобально.

Модель в БД (`prisma/schema.prisma`):

```prisma
model User {
  id        String   @id @default(cuid())
  vkId      String   @unique
  email     String?
  firstName String
  lastName  String
  avatarUrl String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("users")
}
```

## Локальный запуск

Из корня репозитория:

```bash
docker compose up -d db          # Postgres 17 на localhost:5433
cd backend
cp .env.example .env             # и заполнить VK_CLIENT_ID + JWT_SECRET
npx prisma migrate dev
npm run dev                      # http://localhost:3001
```

Фронт (в отдельном терминале):

```bash
cd frontend
npm run dev                      # http://localhost:5173
```

`VITE` проксирует `/api` на `localhost:3001`, поэтому cookie и CORS работают как same-origin.

### Почему база на 5433

На этой машине порт 5432 занят локальным PostgreSQL 18. Docker-база проброшена на
`5433`, чтобы не конфликтовать. Если у вас 5432 свободен — можно поменять порт в
`docker-compose.yml` и `DATABASE_URL`.

## Создание приложения VK ID

1. Откройте <https://id.vk.ru/about/business/go/> и войдите через VK Бизнес ID.
   Для создания приложения нужен профиль бизнеса (его можно подтвердить позже;
   без подтверждения приложения блокируются через 60 дней).
2. **Мои приложения → Добавить приложение**.
3. Платформа — **Web**, укажите название и иконку.
4. **Базовый домен** для локальной разработки — `localhost` (без порта).
5. **Доверенный redirect URL** — `http://localhost/api/auth/vk/callback`.
6. Создайте приложение и скопируйте **ID приложения** в `backend/.env` → `VK_CLIENT_ID`.
7. В разделе **Доступы** включите **Почта** (иначе `email` не придёт) и сохраните.
8. В разделе **Ключи доступа** уровень конфиденциальности оставьте **Публичное**.
   Конфиденциальное приложение требует статический IP бэкенда и `service_token` —
   для локальной разработки это лишнее.

### Локальный вход: только порт 80

VK ID разрешает `http://localhost` только на **80-м порту** (и `https://localhost`
на 443-м). Поэтому для реального входа:

```bash
# backend/.env
FRONTEND_URL=http://localhost

# frontend
npm run dev:vk
```

Откройте <http://localhost> и нажмите «Войти через VK ID». Браузер пойдёт на
`http://localhost/api/auth/vk/start`, Vite проксирует запрос в бэкенд на 3001,
VK вернёт код на `http://localhost/api/auth/vk/callback` — тоже через прокси.

Если порт 80 занят (IIS, другой сервер) — поднимите HTTPS-туннель
(`cloudflared tunnel --url http://localhost:5173` или ngrok), добавьте его домен в
базовые домены и пропишите redirect URL вида
`https://<туннель>/api/auth/vk/callback`.

### Конфиденциальное приложение (потом, для прода)

Если включить уровень «Конфиденциальное»:

- в настройках указывается IP-адрес сервера (обмен кода будет только с него);
- в обмене кода обязателен `service_token` → положите его в `VK_SERVICE_TOKEN`;
- `VK_CLIENT_SECRET` в OAuth 2.1 VK ID не используется (оставлен в `.env` для полноты).

## Проверить, что в БД сохраняется

1. Интеграционные тесты (VK замокан, Postgres настоящий):

   ```bash
   cd backend
   npm test
   ```

   Проверяется: корректный authorize URL с PKCE, сохранение профиля, обновление
   существующего юзера вместо дубликата, отказ при подменённом `state`.

2. Демо без реального VK — оставляет запись в БД:

   ```bash
   npm run demo:auth
   ```

3. Посмотреть запись:

   ```bash
   # из корня
   docker compose exec db psql -U postgres -d poputki \
     -c 'select id, "vkId", "firstName", "lastName", email from users;'

   # или GUI
   cd backend && npm run db:studio
   ```

При реальном входе через VK в таблице появится/обновится строка с вашим VK ID.

## Переменные окружения

| Переменная | Обяз. | Описание |
|---|---|---|
| `DATABASE_URL` | да | строка подключения PostgreSQL |
| `VK_CLIENT_ID` | да | ID приложения VK ID |
| `VK_REDIRECT_URI` | да | должен **побайтово** совпадать с доверенным redirect URL |
| `FRONTEND_URL` | нет | куда редиректить после входа; по умолчанию `http://localhost:5173`, для VK-теста `http://localhost` |
| `CORS_ORIGIN` | нет | разрешённый origin фронтенда; по умолчанию `http://localhost:5173` |
| `SESSION_COOKIE_NAME` | нет | имя cookie сессии, по умолчанию `poputki_session` |
| `SESSION_TTL_DAYS` | нет | срок жизни сессии в днях, по умолчанию 30 |
| `VK_STATE_COOKIE_NAME` | нет | имя cookie для state/PKCE |
| `VK_STATE_TTL_SECONDS` | нет | срок жизни state-cookie, по умолчанию 300 |
| `VK_SERVICE_TOKEN` | нет | только для конфиденциального приложения; для публичного не задаётся |
| `PORT` | нет | по умолчанию 3001 |

> Cookie с флагом `Secure` выставляется автоматически при `NODE_ENV=production`.
> `JWT_SECRET` и `COOKIE_SECURE` больше не используются — сессия хранится в БД.

## Частые ошибки

| Симптом | Причина |
|---|---|
| VK: `redirect_uri` invalid | `VK_REDIRECT_URI` не совпадает с настройкой приложения (схема/порт/путь/слэш) |
| `?auth=error&reason=state` | cookie не дошла (другой хост/порт), истекли 10 минут или включён блокировщик cookie |
| `email` всегда `null` | в приложении не включён доступ «Почта» или не запрошен `scope=email` |
| После входа снова гость | `COOKIE_SECURE=true` на http, либо фронт и бэк на разных доменах |
| Docker не стартует | проверьте свободное место на диске (WSL монтирует диск read-only при нехватке места) и выполните `wsl --shutdown`, затем запустите Docker Desktop заново |
