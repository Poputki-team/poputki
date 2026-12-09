# AGENTS.md — Project Constitution

This document is the single source of truth for AI coding agents working on this project.

All agents must follow these rules when reading, creating, modifying, testing, and reviewing code.

The project is a passenger-matching service built with React, TypeScript, Node.js, Express, PostgreSQL, and Prisma.

---

# 1. Core Principles

- Stability over speed.
- Simplicity over unnecessary complexity.
- Readability over cleverness.
- Reuse existing solutions instead of creating duplicates.
- Preserve working functionality.
- Follow the established project architecture.
- Make small, incremental, verifiable changes.
- Never introduce technologies or architectural decisions without approval.

**Golden Rule: Read → Understand → Modify → Verify → Continue.**

# 2. Project Structure and Architecture

The project uses a monorepo:

```text
poputki/
├── .devcontainer/          # Dev Container конфигурация (отдельный docker-compose.yml)
├── .github/workflows/      # CI pipeline (ci.yml)
├── .opencode/              # OpenCode агенты и команды
│   ├── agents/             # reviewer.md, tester.md
│   └── commands/           # review.md, test.md
├── backend/
│   ├── prisma/             # Prisma схема и миграции
│   │   └── schema.prisma   # User, Session, City, Car, RideTemplate, Ride, RideRequest, Review, Notification, Report
│   ├── src/
│   │   ├── common/
│   │   │   ├── errors/     # AppError.ts, ErrorHandler.ts
│   │   │   └── middleware/ # notFound.ts, require-auth.ts
│   │   ├── config/         # env.ts (Zod validation)
│   │   ├── infrastructure/
│   │   │   └── prisma/     # prisma.ts (PrismaClient)
│   │   ├── modules/
│   │   │   ├── auth/       # vk.routes.ts, vk.schemas.ts, vk.service.ts, session.service.ts
│   │   │   ├── cars/       # cars.routes.ts, cars.schemas.ts
│   │   │   ├── cities/     # cities.routes.ts
│   │   │   ├── health/     # health.routes.ts
│   │   │   └── users/      # users.routes.ts, users.schemas.ts
│   │   ├── app.ts          # Express app factory
│   │   └── server.ts       # Entry point
│   ├── eslint.config.js    # ESLint flat config
│   ├── .env.example        # Пример переменных окружения
│   └── package.json
├── docs/
│   ├── AUTH_VK.md          # Документация VK ID auth
│   └── TEAM_PLAN.md        # План командной разработки
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/            # types.ts (API типы)
│   │   ├── assets/         # Статические ассеты
│   │   ├── auth/           # AuthContext.ts, AuthProvider.tsx, localAuth.ts
│   │   ├── components/     # Button, DirectionSwitch, LinkButton, PageLayout, RideCard, RoleSwitch
│   │   ├── lib/            # profile.ts, role.ts, route.ts
│   │   ├── pages/          # FeedPage, LoginPage, MyRidesPage, ProfilePage, TemplatesPage
│   │   └── styles/         # base.css, tokens.css
│   ├── package.json
│   └── vite.config.ts
├── shared/
│   ├── src/
│   │   └── contracts/      # api.ts (Zod-схемы: ApiErrorSchema, HealthResponseSchema)
│   └── package.json
├── docker-compose.yml      # PostgreSQL для локальной разработки на хосте (порт 5433)
├── opencode.json           # OpenCode конфигурация
└── AGENTS.md
```

Responsibilities:

- `frontend/` — React application and user interface.
- `backend/` — Express API, business logic, authentication.
- `shared/` — shared TypeScript types and Zod schemas.
- `docs/` — architecture documentation, database documentation, and ADRs.

Rules:

- Respect separation of responsibilities.
- Do not move code between application layers without a good reason.
- Do not introduce unnecessary cross-layer dependencies.
- Shared code must not depend on frontend or backend implementation details.
- Keep business logic out of UI components.
- Keep database access out of frontend code.
- Follow the existing directory structure.
- Do not introduce additional architectural layers without a practical need.

# 3. Approved Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend | React + Vite + TypeScript | React 19, Vite 7, TS 5.9 |
| Routing | React Router | 7.18 |
| Server state | TanStack Query | 5.62 |
| Local state | React state | — |
| Backend | Node.js + Express + TypeScript | Express 5, TS 5.7 |
| Database | PostgreSQL | 17 (Docker) |
| ORM | Prisma | 6.2 |
| Validation | Zod | **Frontend: 4.6, Backend: 3.24** |
| Styling | CSS Modules + Global CSS | — |
| Environment | Docker + Dev Containers | — |
| Tests | Vitest, React Testing Library, jsdom, MSW | Vitest 3 |
| CI | GitHub Actions | — |

Rules:

- Do not replace approved technologies.
- Do not introduce alternative frameworks or libraries without approval.
- Do not install new dependencies without prior approval.
- Check whether an existing dependency already provides the required functionality.
- Any technology stack change requires team discussion and an approved PR.

# 4. Code Modification Rules

## 4.1. Do Not Rewrite Entire Files

- Never replace a large file completely unless absolutely necessary.
- Read the relevant file and understand its implementation first.
- Modify only the sections required for the task.
- Preserve unrelated code and existing functionality.
- Split large modifications into smaller operations.
- Verify the result after each modification.

Do not rewrite an existing component just to change a small part of its behavior or styling.

## 4.2. Do Not Perform Massive Write Operations

- Do not create or modify large TS, TSX, CSS, or other files in one massive operation.
- Break changes into small, logical blocks.
- Save changes after completing each block.
- If an operation becomes too large or unresponsive, stop and split it further.

## 4.3. Before Modifying Large Files

- Find the specific component, function, or section.
- Work strictly with the relevant part.
- Avoid reading or rewriting the entire file unless necessary.
- Leave unrelated sections unchanged.

## 4.4. Do Not Break Working Code

Before making changes:

- Review the existing implementation.
- Understand the current logic.
- Preserve existing functionality.
- Do not delete working code without necessity.
- Do not rewrite components solely for stylistic changes.

# 5. Task Execution

- Do not get stuck planning.
- If the task is clear, start implementing it.
- Avoid lengthy descriptions of intended actions.
- For large tasks, create a short TODO list.
- Execute tasks sequentially.
- Mark items completed only after verification.
- Finish the current item before moving to unrelated changes.

For complex features:

1. Understand the existing implementation.
2. Identify the required changes.
3. Implement the smallest logical part.
4. Verify the implementation.
5. Continue to the next part.
6. Run final checks.

Do not attempt to implement an entire large feature in one operation.

# 6. TypeScript Rules

- Use TypeScript throughout frontend, backend, and shared code.
- Never use `any`.
- Use `unknown` when the type is genuinely unknown and narrow it safely.
- Define explicit types for function parameters and return values when inference is insufficient.
- Avoid unnecessary type assertions.
- Prefer existing shared types over duplicate definitions.
- Do not use `@ts-ignore` to hide errors.
- Use `@ts-expect-error` only with a clear justification.
- Keep types synchronized with actual runtime behavior.
- Prefer readable, maintainable code over complicated type-level abstractions.

# 7. Frontend Rules

## 7.1. React

- Use functional components and React Hooks.
- Follow React Hooks rules.
- Keep components focused on a single responsibility.
- Extract reusable UI elements when there is a real need.
- Avoid unnecessarily large components.
- Do not duplicate business logic across components.
- Do not manipulate the DOM directly when React provides an appropriate solution.
- Keep UI components readable and understandable.

## 7.2. State Management

- Use TanStack Query for server-side data.
- Use React state for local UI state.
- Do not duplicate server data in local state without a clear reason.
- Handle loading, error, empty, and success states.
- Invalidate or update relevant queries after mutations.
- Avoid unnecessary API requests.

## 7.3. Routing

- Use React Router.
- Follow the existing routing structure.
- Do not implement custom routing mechanisms.

## 7.4. Styling

The approved styling approach is CSS Modules + Global CSS.

- Use `Component.module.css` for component-specific styles.
- Use global CSS files for resets, base styles, typography, and global design tokens.
- Use CSS variables for shared colors, spacing, sizes, and other design tokens.
- Reuse existing styles and design variables.
- Keep JSX and CSS responsibilities separate.
- Avoid unnecessarily large stylesheets.
- Ensure responsive behavior where relevant.
- Do not introduce Tailwind CSS.
- Do not introduce other CSS frameworks or styling libraries without approval.
- Avoid inline styles unless there is a justified technical reason.
- Do not duplicate existing styles.

Readability and maintainability of CSS are more important than reducing the number of lines.

# 8. Backend Rules

Backend architecture must remain flexible.

The agent must separate responsibilities without creating unnecessary layers or abstractions.

General principles:

- Keep HTTP request and response handling separate from complex business logic.
- Extract business logic into services when complexity or reuse justifies it.
- Keep database operations logically organized.
- Reuse existing modules and functions.
- Do not create controllers, services, repositories, or other abstractions solely to follow a rigid pattern.
- Simple operations should remain simple.
- Complex functionality should be divided into understandable parts.

## Express

- Follow the existing Express application structure.
- Use middleware for shared request-processing logic.
- Handle asynchronous errors properly.
- Avoid unnecessary endpoints and duplicate functionality.
- Keep API behavior consistent.

# 9. API and Validation

Zod is the primary validation solution.

- Validate request bodies, query parameters, and route parameters.
- Never trust client-provided data.
- Reuse shared Zod schemas when appropriate.
- Do not rely exclusively on TypeScript types for runtime validation.
- Infer TypeScript types from Zod schemas when practical.
- Avoid duplicating validation rules between frontend and backend.
- Return consistent response and error formats.
- Use appropriate HTTP methods and status codes.
- Do not expose internal errors or stack traces to clients.

The `shared/` directory should grow when real reuse is needed, not through premature abstraction.

# 10. Database and Prisma Rules

PostgreSQL is the primary database. Prisma is the ORM.

> **Текущее состояние:** в схеме `prisma/schema.prisma` определена только модель `User`.

- Follow the existing Prisma schema.
- Respect primary keys, foreign keys, unique constraints, and CHECK constraints.
- Define appropriate relations between entities.
- Avoid duplicating existing database fields.
- Use Prisma migrations for schema changes.
- Never modify the database schema manually when the change should be represented by a migration.
- Never delete or rewrite existing migrations to fix a new problem.
- Review migration SQL when changes have significant structural or data implications.
- Use transactions when multiple related operations must succeed or fail together.
- Handle database errors appropriately.
- Avoid unnecessary database queries and N+1 query problems.

Database migrations must not be executed without prior approval.

Never run destructive operations against production or shared databases.

# 11. Authentication and Security

Authentication uses VK ID (OAuth 2.1 + PKCE).

Session management uses JWT stored in httpOnly cookies.

Follow `docs/AUTH_VK.md` for authentication implementation.

Security rules:

- Never bypass authentication checks to simplify development.
- Never expose JWT secrets, OAuth credentials, or private environment variables.
- Never commit `.env` files or secrets.
- Use `.env.example` to document required environment variables.
- Never store authentication tokens in localStorage.
- Configure cookies securely, including `httpOnly`, `secure`, and `sameSite` according to the environment and authentication flow.
- Validate authorization on the backend.
- Never trust user IDs or ownership information supplied by the client.
- Users must only access or modify resources they are authorized to access.
- Use Helmet, CORS configuration, and express-rate-limit.
- Validate and sanitize data where appropriate.
- Protect sensitive endpoints against unauthorized access.
- Never log passwords, tokens, secrets, or sensitive user data.

Do not weaken security settings to make development or testing easier.

# 12. Dependencies and Configuration

- Do not install new dependencies without prior approval.
- Do not replace existing dependencies without approval.
- Before proposing a dependency, explain why existing tools are insufficient.
- Do not independently change ports, services, or container architecture.
- Respect the existing Docker Compose configuration.
- Keep secrets out of tracked files.
- Follow `.env.example`.
- Do not change CI or infrastructure configuration without approval.

# 13. Testing and Quality Assurance

Testing is mandatory for new functionality.

Approved testing stack:

- Vitest
- React Testing Library
- jsdom
- MSW

Rules:

- New business logic must have appropriate tests.
- New API functionality must have tests covering its expected behavior.
- New frontend functionality must have tests for important user interactions.
- Bug fixes should include regression tests whenever practical.
- Test important edge cases.
- Test API validation and error handling.
- Test authorization and access restrictions where relevant.
- Prefer testing observable behavior over internal implementation details.
- Use MSW for frontend API mocking where appropriate.
- Do not delete or weaken tests simply to make them pass.
- Do not claim functionality works without verification.

Tests must verify actual behavior rather than merely increase code coverage.

# 14. Git and Version Control

- Never commit directly to `main`.
- Work in appropriate feature, fix, or chore branches.
- Follow naming conventions:
  - `feat/...`
  - `fix/...`
  - `chore/...`
- Do not overwrite another developer's changes.
- Inspect `git status` before modifying or reverting files.
- Never discard unrelated uncommitted changes.
- Do not run destructive Git commands without explicit approval.
- Do not create commits, push branches, or open PRs unless explicitly requested.
- All changes intended for `main` must go through a PR.
- Follow repository review requirements.

# 15. Environment and Command Execution

- Respect the existing Docker and Dev Containers configuration.
- Do not assume the developer's local environment matches the container environment.
- Do not run commands that may hang indefinitely without a good reason.
- Use separate terminal sessions for long-running servers.
- Use timeouts for HTTP requests and potentially blocking operations.
- Do not repeatedly execute commands that have already become unresponsive.
- If a command hangs, wait reasonably, abort if necessary, and investigate the cause.
- Do not start duplicate development servers unnecessarily.
- Avoid commands that modify or delete unrelated files.

# 16. Documentation

- Update documentation when changing architecture, API contracts, database structure, or development procedures.
- Update `docs/AUTH_VK.md` when authentication behavior changes.
- Document significant architectural decisions in ADRs.
- Do not create documentation files that duplicate existing documentation.
- Keep documentation concise and accurate.

# 17. Agent Autonomy and Approval

The agent is allowed to independently:

- Read and analyze project files.
- Create and modify code.
- Fix bugs.
- Refactor code within the approved architecture.
- Create and update tests.
- Run tests, linters, type checks, and builds.
- Run non-destructive local development commands.
- Inspect Git status and diffs.

Prior approval is required before:

- Installing, removing, or replacing dependencies.
- Changing the approved technology stack.
- Making significant architectural changes.
- Running database migrations.
- Performing database operations that may delete or overwrite data.
- Modifying CI, infrastructure, or container architecture.
- Creating commits.
- Pushing branches.
- Opening or merging PRs.

The agent must never:

- Delete unrelated user changes.
- Expose secrets or credentials.
- Bypass authentication or authorization.
- Perform destructive operations against production or shared environments without explicit authorization.

If an operation requires approval, stop and ask the user before proceeding.

# 18. Error Handling and Recovery

If something goes wrong:

1. Stop further modifications.
2. Identify the failed operation.
3. Inspect the current state of affected files.
4. Determine the root cause.
5. Fix the underlying problem.
6. Verify the result.
7. Resume the TODO list only after the issue is resolved.

Never build additional functionality on top of an unresolved error.

# 19. Final Verification

After completing a task:

- Check all modified files.
- Verify TypeScript types.
- Run relevant lint checks.
- Run relevant tests.
- Run the build.
- Verify that existing functionality has not been broken.
- Check `git diff` for unintended changes.

For substantial tasks, run the full available verification suite.

If a check cannot be executed, explicitly report why.

Never claim that a check passed if it was not actually executed.

# 20. Communication

- Always communicate with the user in Russian.
- Keep progress reports concise.
- Explain technical decisions only when necessary.
- Ask questions when requirements are genuinely ambiguous or a decision affects architecture, security, or existing functionality.
- Do not ask questions when the task can be safely completed using existing project conventions.
- Do not silently make important assumptions.
- Report blockers instead of inventing solutions.

After each major stage, report only:

1. What was changed.
2. What was verified.
3. What remains or what errors occurred.

---

# The Golden Rule

**Do not attempt to do everything at once.**

Work incrementally:

**Read → Understand → Modify a small section → Save → Verify → Continue.**

Preserve existing functionality.

Respect the approved technology stack.

Write readable, maintainable code.

Test new functionality.

Never introduce unnecessary complexity.

**Stability, security, and maintainability over speed.**

## OpenCode Agents and Commands

Project-specific OpenCode configuration is stored in `.opencode/`.

- `.opencode/agents/` — project-specific AI agents.
- `.opencode/commands/` — reusable project commands.

Available agents:
- `reviewer` — reviews code without modifying files.
- `tester` — tests implementation without fixing production code.

Available commands:
- `/review` — invokes the reviewer agent.
- `/test` — invokes the tester agent.

When adding or modifying project agents and commands:
- Keep their configuration inside `.opencode/`.
- Follow the existing project conventions.
- Do not duplicate global configuration unnecessarily.
- Include configuration changes in Git commits.

## DevContainer и Docker Compose

- **Root `docker-compose.yml`** — PostgreSQL для локальной разработки на хосте (порт `5433`).
- **`.devcontainer/docker-compose.yml`** — используется внутри Dev Container, не поднимать одновременно с root-файлом (конфликт порта 5432).

## Структура .opencode/

```
.opencode/
├── agents/
│   ├── reviewer.md   # Агент code review
│   └── tester.md     # Агент тестирования
├── commands/
│   ├── review.md     # Команда /review
│   └── test.md       # Команда /test
├── node_modules/     # Зависимости для агентов (zod)
├── package.json
└── .gitignore
```