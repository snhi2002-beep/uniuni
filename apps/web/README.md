# UniUni Workbench frontend

The Next.js App Router frontend provides the UniUni lost-and-found feed, post creation, post detail views, and direct messaging. It communicates with the existing Express API through a same-origin `/api/*` rewrite so the ThunderID session cookie stays on the frontend origin.

## Local development

Requirements: Node.js 24.21 or newer and pnpm 12.4.2.

1. Configure the API by copying `apps/api/.env.example` to `apps/api/.env`. Set the PostgreSQL connection string and ThunderID client credentials.
2. Keep `FRONTEND_URL=http://localhost:5000` in the API environment for local development. This is the port used by the Next.js dev server.
3. Copy `apps/web/.env.example` to `apps/web/.env.local`. The default API origin is `http://localhost:3000`.
4. From the repository root run:

```bash
pnpm install
pnpm --filter api dev
```

In a second terminal run:

```bash
pnpm --filter web dev
```

Open http://localhost:5000.

The frontend proxies browser requests under `/api/*` to the API. The frontend obtains the current access token from `GET /config`, keeps it in memory, and sends it as a Bearer token on API requests. The token is never hard-coded.

## Docker Compose

From the repository root, copy `.env.example` to `.env`, set the PostgreSQL and ThunderID values, then run:

```bash
docker compose up --build -d
```

Open http://localhost:3000. The web container reaches the API at `http://api:3000`; port 3001 is published on the host for direct API access. The API health check verifies database connectivity before the web container starts.

Set `FRONTEND_URL` to the actual public frontend origin when deploying. Configure the same origin in `CORS_ORIGINS` when direct cross-origin API requests are required. The ThunderID client/provider must allow the configured sign-in and sign-out return URLs.

## Frontend commands

```bash
pnpm --filter web lint
pnpm --filter web build
pnpm --filter web start
```

The production server listens on port 3000.

## Existing API routes used

| Purpose | Method and route | Authentication |
|---|---|---|
| Read current session and access token | `GET /config` | ThunderID session cookie |
| Sign in | `GET /login` | Redirect flow |
| Sign out | `GET /logout` | ThunderID session cookie |
| Read feed | `GET /post/` | Public |
| Read one post | `GET /post/:id` | Public |
| Publish a post | `POST /post/` | Bearer token |
| Delete own post | `DELETE /post/:id` | Bearer token |
| Read all messages | `GET /message/` | Bearer token |
| Read a conversation | `GET /message/?with=USER_ID` | Bearer token |
| Send a message | `POST /message/send?to=USER_ID` | Bearer token |

Message bodies use `{ "text": "..." }`. Post bodies use `{ "content": "...", "postType": "FOUND" }` or `LOST`.

## Data and feature boundaries

Posts and direct messages are stored in PostgreSQL by the existing API. Direct-message inboxes and threads refresh by polling because the API does not expose a realtime event route.

The API does not expose persisted likes, comments, nested replies, reshares, follows, a user directory, or notifications. The frontend does not fake server-side persistence for those features.
