# UniUni

UniUni is a lost-and-found community application for sharing FOUND and LOST listings and messaging other members.

## Applications

- `apps/web`: Next.js App Router frontend.
- `apps/api`: Express 5 API using ThunderID authentication and Prisma ORM 8 (PostgreSQL).
- `packages/*`: shared workspace packages.

## Requirements

- Node.js 24.21+
- pnpm 12.4.2
- PostgreSQL 15+
- A configured ThunderID application/client

## Local development

Install dependencies from the repository root:

```bash
corepack enable
corepack prepare pnpm@12.4.2 --activate
pnpm install
```

Configure the API:

```bash
# Copy apps/api/.env.example to apps/api/.env
```

Set `DATABASE_URL`, `THUNDERID_BASE_URL`, `THUNDERID_CLIENT_ID`, and `THUNDERID_CLIENT_SECRET`. Keep `FRONTEND_URL=http://localhost:5000` for local development.

Configure the frontend:

```bash
# Copy apps/web/.env.example to apps/web/.env.local
```

Start the API and web app in separate terminals:

```bash
pnpm --filter api dev
pnpm --filter web dev
```

Open http://localhost:5000. The API listens on port 3000 by default.

Before starting the app, check the database's existing migration state. From the repository root, set `DATABASE_URL` in your shell or `apps/api/.env`, then run:

```bash
pnpm --filter api exec prisma migration status --db "$DATABASE_URL"
pnpm --filter api exec prisma db migrate --dry-run --db "$DATABASE_URL"
```

Apply the migrations only after reviewing the status and preview:

```bash
pnpm --filter api exec prisma db migrate --db "$DATABASE_URL"
pnpm --filter api exec prisma db verify --db "$DATABASE_URL"
```

**Do not run migrations blindly on a non-empty database with no Prisma contract signature.** Back up the database and follow the Prisma 8 database-adoption / `db sign` procedure for the migration state it already matches. See [apps/api/prisma-8.md](apps/api/prisma-8.md) for the safe process.

## Docker Compose

Copy `.env.example` to `.env` and set the PostgreSQL and ThunderID credentials. Then run:

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f api web
```

Open http://localhost:3000. The API is available on the host at http://localhost:3001 and listens on port 3000 inside the Docker network. Compose creates its own bridge network. The API health check verifies that it can query the PostgreSQL Post table before the web container starts.

For Docker Desktop, the example environment uses `host.docker.internal` to reach PostgreSQL and ThunderID running on the host. On Linux, Compose adds the host-gateway mapping. For hosted services, replace these values with their real DNS names and use a valid TLS certificate for ThunderID.

## API routes

| Route | Purpose | Access |
|---|---|---|
| `GET /health` | API and database readiness | Public |
| `GET /login` | ThunderID sign-in | Public |
| `GET /logout` | ThunderID sign-out | Session |
| `GET /config` | Current profile and access token | Session |
| `GET /post/` | List posts, newest first | Public |
| `POST /post/` | Create a FOUND or LOST post | Bearer token |
| `GET /post/:id` | Read a post | Public |
| `DELETE /post/:id` | Delete own post | Bearer token |
| `GET /message/` | List messages for current user | Bearer token |
| `GET /message/?with=USER_ID` | Read a two-way conversation | Bearer token |
| `POST /message/send?to=USER_ID` | Send a direct message | Bearer token |

Protected routes validate the Bearer token with ThunderID's `/oauth2/userinfo` endpoint. The frontend reads the current access token from `GET /config` and attaches it to subsequent API requests.

## Database

The PostgreSQL database contains:

- `User`: ThunderID subject ID (primary key), display name, email, profile picture, preferred username, and timestamps.
- `Post`: author ID, content, FOUND/LOST type, creation and update timestamps. `Post.userId` references `User.id`.
- `Message`: sender ID/name, receiver ID, message text and creation timestamp. Both message user IDs reference `User.id`.

ThunderID remains the identity and authentication provider. On `GET /config`, the API retrieves the verified ThunderID user profile and upserts it into `User`; protected post and message requests also synchronize the current profile. The ThunderID `sub` is used as the stable local user ID.

At API startup, an idempotent database bootstrap creates the `User` table, backfills IDs already used by posts/messages, and adds the foreign keys. This preserves existing post and message rows. A recipient who has not signed in to UniUni yet receives a placeholder user row when someone messages them; their real ThunderID profile replaces it on their next sign-in.

## Current limitations

- Direct messages refresh through polling; there is no WebSocket or realtime API.
- The API has no persisted endpoints for likes, comments, reshares, follows, notifications, or user discovery.
- Message history is returned as a full list; pagination is not implemented yet.

## Useful commands

```bash
pnpm build
pnpm lint
pnpm test
pnpm --filter api build
pnpm --filter web build
```
