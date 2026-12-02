# AGENTS.md

Passenger ride-sharing monorepo. Two independent npm packages — there is **no root `package.json` and no workspace tooling**. The backend is a real Express API (currently auth only); rides/bookings in the UI are a localStorage mock.

## Layout and entrypoints

- `backend/src/server.ts` — boot/shutdown; `backend/src/app.ts` — app factory (helmet, CORS, `/api/health`, `/api/auth`).
- `backend/src/routes/auth.ts` — VK ID OAuth, session cookie, `GET/PATCH /api/auth/me`, `POST /api/auth/logout`. Auth details live in `docs/AUTH_VK.md`.
- `backend/prisma/schema.prisma` — only the `User` model exists. Do not assume `Ride`/`Booking` tables.
- `frontend/src/main.tsx` — providers; `frontend/src/App.tsx` — routes. Auth state comes from `useAuth()` in `frontend/src/auth/AuthContext.ts`.
- `frontend/src/api/rides.ts` — rides/bookings are seeded mock data in `localStorage` (`poputki.rides.v2`, `poputki.bookings.v2`). There are no backend ride endpoints.
- `shared/` and `docs/STACK.md` are mentioned in `README.md` but **do not exist**. `frontend/README.md` is the untouched Vite template.
- `repomix-output.xml` is a generated repo snapshot; do not edit it or treat it as source.

## Setup and run

Run npm commands inside `backend/` or `frontend/`; there are no root scripts.

Backend:

```bash
cd backend
cp .env.example .env        # fill VK_CLIENT_ID and JWT_SECRET (32+ chars)
npm install                 # postinstall runs prisma generate
npm run db:up               # Postgres 17 on host port 5433
npx prisma migrate dev      # requires approval
npm run dev                 # http://localhost:3001
```

`src/env.ts` validates env with Zod at import time — missing variables crash immediately.

Frontend:

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173, no VK login
npm run dev:vk              # port 80 — required for real VK ID login
```

Vite proxies `/api` to `localhost:3001`. Call the API with relative `/api/...` URLs and `credentials: 'include'` so cookies work.

## Verification

- Backend build: `npm run build` (`tsc -p tsconfig.json`; checks `src/` only, `tests/` is excluded).
- Backend tests: `npm test` (currently 4 auth tests). Start Postgres first (`npm run db:up`). They hit a **real Postgres**, run serially, and use the dev database by default, deleting only their fixture user. VK HTTP calls are mocked.
- Single backend test: `npx vitest run tests/auth.test.ts -t "rejects a callback"`.
- Override the test DB with `TEST_DATABASE_URL` (default `postgresql://postgres:postgres@localhost:5433/poputki?schema=public`).
- Frontend build: `npm run build` (`tsc --noEmit && vite build`).
- Frontend lint: `npm run lint`.
- Frontend tests: none exist and there is no Vitest/jsdom config yet (the deps are installed). `npm test` is watch mode; use `npm run test:run` in automation.
- Known baseline — not caused by your change: `npm run lint:css` fails because no stylelint config exists, and `npm run format:check` currently reports 10 unformatted files. Avoid `npm run fix`; it would rewrite those files and still fail on CSS.
- The backend has no lint/format/typecheck scripts; `npm run build` is its only typecheck.

## Non-obvious behavior

- Backend is ESM (`"type": "module"`, NodeNext): relative imports need a `.js` extension even in `.ts` files.
- Zod majors differ: backend `3.24`, frontend `4.6`. Do not import schemas across packages; `shared/` does not exist yet.
- VK ID only accepts `http://localhost` on port 80. `VK_REDIRECT_URI` must byte-match the VK app; for `npm run dev:vk` set `FRONTEND_URL=http://localhost`. See `docs/AUTH_VK.md`.
- Root `docker-compose.yml` starts **only Postgres** on 5433 (the README claim about db + backend + frontend is stale). The Dev Container uses `.devcontainer/docker-compose.yml`, where the DB is `db:5432`.
- Never edit files in `backend/prisma/migrations/`; add a new migration instead.
- `npm run demo:auth` mocks VK but writes a demo user to the real DB and leaves it there.
- Security middleware currently installed: `helmet` and `cors`. `express-rate-limit` is planned but not installed.
- No `.github/` workflows exist yet, despite the CI mentions in `README.md`.

## Conventions and approvals

- Reply to the user in Russian. Keep changes small; read the relevant code before editing.
- TypeScript is strict: no `any`, no `@ts-ignore`; use `unknown` and narrow it.
- Styling is plain global CSS in `frontend/src/styles/{base,components,pages}.css` (no CSS Modules files currently). No Tailwind or other CSS frameworks.
- Validate request input with Zod. API errors use `{ error: 'code', issues?: [{ path, message }] }` (see `backend/src/routes/auth.ts`).
- Keep the backend flat: routes, `auth/` modules, Prisma. Do not add controllers/services/repositories without a real need.
- Auth stays in an httpOnly JWT cookie; never localStorage. Never weaken CORS, cookie, or auth checks.
- Never commit `.env` or secrets; document new variables in `backend/.env.example`.
- Ask before: installing/removing dependencies, stack or architecture changes, running migrations or destructive DB operations, changing CI/containers, committing, or opening PRs. `opencode.json` denies `git push` and asks for other bash commands.
- Branches: `feat/...`, `fix/...`, `chore/...`; `main` is PR-only.
- OpenCode: `/review` runs the read-only reviewer; `/test` runs the tester, which may add test files but must not change production code.
