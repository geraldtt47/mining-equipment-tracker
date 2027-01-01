# Multi-stage: Express API + Vite web SPA on one port (see docs/deployment/single-port-api-and-spa.md)
FROM oven/bun:1.3-alpine AS deps
WORKDIR /app

COPY package.json bun.lock turbo.json ./
COPY apps/web/package.json apps/web/
COPY apps/marketing/package.json apps/marketing/
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
COPY apps/storybook/package.json apps/storybook/
COPY apps/storybook-native/package.json apps/storybook-native/
COPY packages/database/package.json packages/database/
COPY packages/auth/package.json packages/auth/
COPY packages/email/package.json packages/email/
COPY packages/ui/package.json packages/ui/
COPY packages/ui-mobile/package.json packages/ui-mobile/
COPY packages/theme/package.json packages/theme/
COPY packages/shared/package.json packages/shared/
COPY packages/rag-engine/package.json packages/rag-engine/
COPY packages/domains/hierarchy/package.json packages/domains/hierarchy/
COPY packages/domains/users/package.json packages/domains/users/
COPY packages/domains/assignments/package.json packages/domains/assignments/
COPY packages/domains/inspections/package.json packages/domains/inspections/
COPY packages/domains/ai-analysis/package.json packages/domains/ai-analysis/
COPY packages/features/assignments/web/package.json packages/features/assignments/web/
COPY e2e/package.json e2e/

RUN bun install --frozen-lockfile --ignore-scripts

FROM deps AS builder
COPY . .
RUN bun install --frozen-lockfile --ignore-scripts

ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
ENV BETTER_AUTH_SECRET=build-time-secret-not-used
ENV NODE_ENV=production
# Cap Node heap on shared 8 GB VPS builds (Helpdesk/Contralysis pattern — with --concurrency=1 avoids host OOM).
ENV NODE_OPTIONS=--max-old-space-size=1024
ENV TURBO_TELEMETRY_DISABLED=1

RUN bun run theme:build
RUN cd packages/database && bunx prisma generate
RUN bunx turbo run build --filter=web --filter=api --concurrency=1

FROM oven/bun:1.3-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/package.json ./apps/api/
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/scripts ./apps/api/scripts
# Bun seed scripts import from src/ (minio, avatars, workers); API still runs dist/
COPY --from=builder /app/apps/api/src ./apps/api/src
# Mining demo uploads component/personnel photos from repo-root placeholder-images/
COPY --from=builder /app/placeholder-images ./placeholder-images
# Bun isolates workspace deps here (cors, express, @repo/* links)
COPY --from=builder /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=builder /app/apps/web/dist ./apps/web/dist
# Runtime TS packages linked from apps/api/node_modules/@repo/*
COPY --from=builder /app/packages/auth ./packages/auth
COPY --from=builder /app/packages/email ./packages/email
COPY --from=builder /app/packages/shared ./packages/shared
COPY --from=builder /app/packages/domains ./packages/domains
COPY --from=builder /app/packages/rag-engine ./packages/rag-engine
COPY --from=builder /app/packages/database ./packages/database

COPY docker/docker-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

WORKDIR /app/apps/api
ENTRYPOINT ["/entrypoint.sh"]
CMD ["bun", "dist/index.js"]
