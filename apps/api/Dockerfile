ARG NODE_VERSION=24.22.1
FROM node:${NODE_VERSION}-slim

WORKDIR /app

ENV PNPM_HOME="/pnpm"
ENV PATH="${PNPM_HOME}:${PATH}"

RUN corepack enable && corepack prepare pnpm@12.4.2 --activate

COPY . .
RUN pnpm install --no-frozen-lockfile
RUN pnpm --filter api build

ENV NODE_ENV=production
ENV APP_PORT=3000

USER node

EXPOSE 3000

CMD ["node", "apps/api/dist/server.js"]
