# Kanban Workspace

Monorepo for anonymous kanban boards: a Next.js frontend and an Express + MongoDB API.

Live app: [https://kanban-workspace-frontend.vercel.app/](https://kanban-workspace-frontend.vercel.app/)

## Stack

| Package            | Path            | Technologies                                                                   |
| ------------------ | --------------- | ------------------------------------------------------------------------------ |
| `@kanban/frontend` | `apps/frontend` | Next.js, React, RTK Query, Base UI, react-hook-form + zod, Sass (BEM), dnd-kit |
| `@kanban/backend`  | `apps/backend`  | Express, TypeScript, MongoDB (Mongoose)                                        |

## Requirements

- Node.js >= 22 (pnpm 11 needs the `node:sqlite` built-in)
- **pnpm** >= 9 (the only package manager used in this repo)
- Docker (for local MongoDB) or your own MongoDB / Atlas

## Setup

```bash
pnpm install
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env.local
```

## Development

Start the database first — without it the backend exits with
`MongooseServerSelectionError: connect ECONNREFUSED 127.0.0.1:27017`:

```bash
pnpm db:up      # MongoDB in Docker, waits for the healthcheck
```

Then the apps:

```bash
# both in parallel
pnpm dev

# separately
pnpm dev:frontend   # http://localhost:3000
pnpm dev:backend    # http://localhost:4000
```

Database helpers:

```bash
pnpm db:down    # stop (data in the volume is kept)
pnpm db:reset   # drop the volume and start a clean database
```

`docker-compose.yml` runs MongoDB as a single-node replica set (`rs0`):
`PATCH /api/cards/:id/move` uses a transaction, which would fall back on a
standalone server. The default connection string is
`mongodb://127.0.0.1:27017/kanban` in `apps/backend/.env`; for Atlas, replace it.

## API (backend)

| Method             | Path                  | Description                                           |
| ------------------ | --------------------- | ----------------------------------------------------- |
| `GET`              | `/health`             | Healthcheck                                           |
| `GET/POST`         | `/api/boards`         | List (newest first, `?limit=N`) / create boards       |
| `GET/PATCH/DELETE` | `/api/boards/:id`     | Board by `_id` (`GET` includes cards)                 |
| `GET/POST`         | `/api/cards`          | Cards (`GET` requires `?boardId=`)                    |
| `GET/PATCH/DELETE` | `/api/cards/:id`      | Card by id (PATCH: title, description)                |
| `PATCH`            | `/api/cards/:id/move` | Change `status` and `order`; neighboring orders shift |

There is no authentication — access is anonymous.

## Tests

### Frontend

Unit and component tests with Vitest, Testing Library, and MSW. No running API is required.

```bash
pnpm --filter @kanban/frontend test
pnpm --filter @kanban/frontend test:watch
pnpm --filter @kanban/frontend test:coverage
pnpm --filter @kanban/frontend typecheck
```

### Backend

Integration tests boot the app via `createApp()` and hit real HTTP endpoints.
The database is `mongodb-memory-server`. Local MongoDB is not needed, but the
first run downloads a `mongod` binary (cached under `node_modules/.cache`).

```bash
pnpm --filter @kanban/backend test
pnpm --filter @kanban/backend test:watch
pnpm --filter @kanban/backend test:coverage
pnpm --filter @kanban/backend typecheck
```

The in-memory database is a single-node replica set so `PATCH /api/cards/:id/move`
runs inside a transaction. On a standalone server the tests would hit the
fallback path and skip the main one.

## CI

[`.github/workflows/quality.yml`](.github/workflows/quality.yml) runs on push to
`main`/`master`, on pull requests, and via `workflow_dispatch`:

- **Format** — `pnpm format:check`
- **Frontend** — lint, typecheck, tests
- **Backend** — lint, typecheck, tests (MongoDB binaries are cached)

## Docker

Application images (not the Compose MongoDB service). Build from the repo root:

```bash
docker build -f apps/backend/Dockerfile -t kanban-backend .
docker build -f apps/frontend/Dockerfile -t kanban-frontend .
```

```bash
docker run --rm -p 4000:4000 \
  -e MONGODB_URI=mongodb://host.docker.internal:27017/kanban \
  -e CORS_ORIGIN=http://localhost:3000 \
  kanban-backend

docker run --rm -p 3000:3000 kanban-frontend
```

`NEXT_PUBLIC_API_URL` is baked in at frontend build time (`--build-arg`),
default `http://localhost:4000`.

## Scripts

```bash
pnpm build          # build all packages
pnpm lint           # eslint
pnpm typecheck      # tsc
pnpm test           # tests in all packages
pnpm test:coverage  # tests with coverage thresholds
pnpm format         # prettier
pnpm format:check
```

## Layout

```
kanban-workspace/
├── .github/workflows/   # GitHub Actions
├── apps/
│   ├── frontend/        # Next.js (Dockerfile included)
│   └── backend/         # Express API (Dockerfile included)
├── docker-compose.yml   # local MongoDB replica set
├── pnpm-workspace.yaml
└── package.json
```
