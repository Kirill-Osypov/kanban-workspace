# Kanban Workspace

Monorepo для анонимных kanban-досок: Next.js фронтенд, Express + MongoDB API, Playwright E2E (папка `tests`).

## Стек

| Пакет              | Путь            | Технологии                                                                     |
| ------------------ | --------------- | ------------------------------------------------------------------------------ |
| `@kanban/frontend` | `apps/frontend` | Next.js, React, RTK Query, Base UI, react-hook-form + zod, Sass (BEM), dnd-kit |
| `@kanban/backend`  | `apps/backend`  | Express, TypeScript, MongoDB (Mongoose)                                        |
| E2E                | `tests`         | Playwright (пока не настроен)                                                  |

## Требования

- Node.js >= 20
- **pnpm** >= 9 (единственный пакетный менеджер проекта)
- Docker (для локальной MongoDB) либо своя MongoDB / Atlas

## Установка

```bash
pnpm install
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env.local
```

## Разработка

Сначала база — без неё backend упадёт с `MongooseServerSelectionError: connect ECONNREFUSED 127.0.0.1:27017`:

```bash
pnpm db:up      # MongoDB в docker, ждёт готовности healthcheck
```

Затем приложения:

```bash
# оба параллельно
pnpm dev

# по отдельности
pnpm dev:frontend   # http://localhost:3000
pnpm dev:backend    # http://localhost:4000
```

Управление базой:

```bash
pnpm db:down    # остановить (данные в volume сохраняются)
pnpm db:reset   # снести volume и поднять чистую базу
```

`docker-compose.yml` поднимает MongoDB как однонодовый replica set (`rs0`): `PATCH /api/cards/:id/move`
работает в транзакции, а на standalone-сервере уходил бы в fallback-ветку. Строка подключения по
умолчанию — `mongodb://127.0.0.1:27017/kanban` в `apps/backend/.env`; для Atlas просто замените её.

## API (backend)

| Метод              | Путь                  | Описание                                            |
| ------------------ | --------------------- | --------------------------------------------------- |
| `GET`              | `/health`             | Healthcheck                                         |
| `GET/POST`         | `/api/boards`         | Список (новые первыми, `?limit=N`) / создание досок |
| `GET/PATCH/DELETE` | `/api/boards/:id`     | Доска по `_id` (`GET` сразу с карточками)           |
| `GET/POST`         | `/api/cards`          | Карточки (`GET` требует `?boardId=`)                |
| `GET/PATCH/DELETE` | `/api/cards/:id`      | Карточка по id (PATCH: title, description)          |
| `PATCH`            | `/api/cards/:id/move` | Смена `status` и `order`, соседние order сдвигаются |

Аутентификации нет — доступ анонимный.

## Тесты backend

Integration-тесты поднимают приложение через `createApp()` и бьют по реальным
HTTP-эндпоинтам, база — `mongodb-memory-server`. Локальная MongoDB не нужна, но
при первом запуске скачивается бинарник mongod (кешируется в `node_modules/.cache`).

```bash
pnpm --filter @kanban/backend test           # весь набор
pnpm --filter @kanban/backend test:watch     # watch-режим
pnpm --filter @kanban/backend test:coverage  # с покрытием и порогами
pnpm --filter @kanban/backend typecheck      # tsc по src + tests
```

In-memory база поднимается как однонодовый replica set: `PATCH /api/cards/:id/move`
работает в транзакции, и на standalone-сервере тесты уходили бы в fallback-ветку,
не проверяя основной путь.

## Скрипты

```bash
pnpm build          # сборка всех пакетов
pnpm lint           # eslint
pnpm typecheck      # tsc
pnpm test           # тесты по всем пакетам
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
