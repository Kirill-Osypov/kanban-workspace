# Kanban Workspace

Monorepo для анонимных kanban-досок: Next.js фронтенд, Express + MongoDB API, Playwright E2E (папка `tests`).

## Стек

| Пакет              | Путь            | Технологии                                         |
| ------------------ | --------------- | -------------------------------------------------- |
| `@kanban/frontend` | `apps/frontend` | Next.js, React, Redux Toolkit, Sass (BEM), dnd-kit |
| `@kanban/backend`  | `apps/backend`  | Express, TypeScript, MongoDB (Mongoose)            |
| E2E                | `tests`         | Playwright (пока не настроен)                      |

## Требования

- Node.js >= 20
- **pnpm** >= 9 (единственный пакетный менеджер проекта)
- MongoDB (локально или Atlas)

## Установка

```bash
pnpm install
cp apps/backend/.env.example apps/backend/.env
```

## Разработка

```bash
# оба приложения параллельно
pnpm dev

# по отдельности
pnpm dev:frontend   # http://localhost:3000
pnpm dev:backend    # http://localhost:4000
```

## API (backend)

| Метод              | Путь              | Описание                             |
| ------------------ | ----------------- | ------------------------------------ |
| `GET`              | `/health`              | Healthcheck                                      |
| `GET/POST`         | `/api/boards`          | Список / создание досок                          |
| `GET/PATCH/DELETE` | `/api/boards/:id`      | Доска по `_id` (`GET` сразу с карточками)        |
| `GET/POST`         | `/api/cards`           | Карточки (`GET` требует `?boardId=`)             |
| `GET/PATCH/DELETE` | `/api/cards/:id`       | Карточка по id (PATCH: title, description)       |
| `PATCH`            | `/api/cards/:id/move`  | Смена `status` и `order`, соседние order сдвигаются |

Аутентификации нет — доступ анонимный.

## Скрипты

```bash
pnpm build          # сборка всех пакетов
pnpm lint           # eslint
pnpm format         # prettier
pnpm format:check
```

## Структура

```
kanban-workspace/
├── apps/
│   ├── frontend/     # Next.js
│   └── backend/      # Express API
├── tests/            # Playwright E2E
├── pnpm-workspace.yaml
└── package.json
```
