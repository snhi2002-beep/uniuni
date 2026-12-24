ARG NODE_VERSION=24.22.1
FROM node:${NODE_VERSION}-slim AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="${PNPM_HOME}:${PATH}"
RUN corepack enable

FROM base AS builder
WORKDIR /app

RUN corepack prepare pnpm@12.4.2 --activate

COPY . .
RUN pnpm install --no-frozen-lockfile

# Resolve API requests through the Docker network at runtime/build time.
ARG API_INTERNAL_URL=http://api:3000
ARG NEXT_PUBLIC_API_HOST=http://api:3000
ENV API_INTERNAL_URL=${API_INTERNAL_URL}
ENV NEXT_PUBLIC_API_HOST=${NEXT_PUBLIC_API_HOST}

RUN pnpm --filter web build

FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/public ./apps/web/public

USER nextjs

EXPOSE 3000

CMD ["node", "apps/web/server.js"]
