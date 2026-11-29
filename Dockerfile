# syntax=docker/dockerfile:1.7

FROM node:24-alpine AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    NX_DAEMON=false \
    NX_NO_CLOUD=true
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY apps/web/package.json apps/web/
COPY apps/e2e/package.json apps/e2e/
COPY apps/fixtures/package.json apps/fixtures/
COPY libs/shared/package.json libs/shared/
COPY libs/backend/database/package.json libs/backend/database/
COPY libs/backend/monitoring/package.json libs/backend/monitoring/
COPY libs/frontend/ui/package.json libs/frontend/ui/
COPY libs/frontend/data-access/package.json libs/frontend/data-access/
RUN --mount=type=cache,id=pnpm-store,target=/root/.cache/pnpm \
    pnpm config set store-dir /root/.cache/pnpm && pnpm install --frozen-lockfile
COPY . .
RUN pnpm exec nx run-many -t build -p api worker web --skip-nx-cache
RUN pnpm deploy --filter @shm/api --prod --legacy /out/api \
 && pnpm deploy --filter @shm/worker --prod --legacy /out/worker

FROM node:24-alpine AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out/api ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--enable-source-maps", "dist/main.js"]

FROM node:24-alpine AS worker
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out/worker ./
USER node
CMD ["node", "--enable-source-maps", "dist/main.js"]

FROM nginxinc/nginx-unprivileged:1-alpine AS web
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
