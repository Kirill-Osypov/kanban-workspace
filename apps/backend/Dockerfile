# Build from the repository root:
#   docker build -f apps/backend/Dockerfile -t kanban-backend .
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
RUN pnpm install --frozen-lockfile --filter @kanban/backend...
COPY apps/backend apps/backend
RUN pnpm --filter @kanban/backend build
RUN pnpm --filter @kanban/backend --prod deploy --legacy /app \
  && cp -R apps/backend/dist /app/dist

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S nodejs && adduser -S nodejs -G nodejs
COPY --from=build --chown=nodejs:nodejs /app ./
USER nodejs
EXPOSE 4000
ENV PORT=4000
CMD ["node", "dist/index.js"]
